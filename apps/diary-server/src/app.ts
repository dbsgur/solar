import 'reflect-metadata';
import cors from '@koa/cors';
import Koa from 'koa';
import { koaBody } from 'koa-body';
import KoaRatelimit from 'koa-ratelimit';
import { config } from './config';
import {
    HttpError,
    errorHandler,
    requestLoggerMiddleware,
    uuidMiddleware,
} from './middlewares';
import { healthRouter, router } from './routes';

export interface CreateAppOptions {
    /** 테스트 등에서 config 값을 덮어쓸 때 사용 */
    rateLimitPerMinute?: number;
    isProduction?: boolean;
}

export const createApp = ({
    rateLimitPerMinute = config.rateLimitPerMinute,
    isProduction = config.isProduction,
}: CreateAppOptions = {}) => {
    const app = new Koa();
    // NOTE: 리버스 프록시(nginx 등) 뒤라면 TRUST_PROXY=<프록시 개수> 로 설정한다.
    // maxIpsCount 를 제한해야 클라이언트가 위조한 X-Forwarded-For 로 rate limit 을 우회하지 못한다.
    app.proxy = config.trustProxy > 0;
    app.maxIpsCount = config.trustProxy;

    app.use(uuidMiddleware);
    app.use(requestLoggerMiddleware);
    app.use(errorHandler({ isProduction }));
    app.use(
        cors({
            origin: (ctx) => {
                const origin = ctx.get('Origin');
                // NOTE: CORS_ORIGIN 미설정 시 개발 환경에서만 모든 origin 허용
                if (config.corsOrigins.length === 0) {
                    return isProduction ? '' : origin || '*';
                }
                return config.corsOrigins.includes(origin) ? origin : '';
            },
            // NOTE: 브라우저 코드가 429 의 대기 시간 / 남은 횟수를 읽을 수 있게 노출한다.
            exposeHeaders: [
                'X-Request-Id',
                'Retry-After',
                'Rate-Limit-Remaining',
                'Rate-Limit-Reset',
                'Rate-Limit-Total',
            ],
        }),
    );
    // NOTE: 헬스체크(LB / k8s probe)는 rate limit 대상에서 제외한다.
    app.use(healthRouter.routes());

    // NOTE: memory 드라이버는 IP 별 엔트리를 지우지 않으므로 주기적으로 비운다.
    // 인스턴스가 여러 대라면 redis 드라이버로 바꿀 것.
    const rateLimitDb = new Map();
    setInterval(() => rateLimitDb.clear(), 10 * 60_000).unref();
    app.use(
        KoaRatelimit({
            driver: 'memory',
            db: rateLimitDb,
            duration: 60_000,
            max: rateLimitPerMinute,
            errorMessage: 'I hate you. I shoot solar beam~!☀️☀️☀️☀️',
            // NOTE: throw 해야 error-handler 가 JSON 포맷으로 응답한다.
            throw: true,
            id: (ctx) => ctx.ip,
            headers: {
                remaining: 'Rate-Limit-Remaining',
                reset: 'Rate-Limit-Reset',
                total: 'Rate-Limit-Total',
            },
        }),
    );
    // NOTE: multipart(파일 업로드)는 전역으로 켜지 않는다. 필요한 라우트에만
    // koaBody({ multipart: true, formidable: { maxFileSize } }) 를 붙이고 temp 파일을 정리할 것.
    app.use(
        koaBody({
            jsonLimit: '1mb',
            formLimit: '1mb',
            textLimit: '1mb',
            // NOTE: 깨진 JSON 등 파싱 실패는 클라이언트 잘못이므로 400 으로 응답한다.
            //       body 가 너무 크면(413), 지원하지 않는 인코딩(415) 처럼 파서가 준 4xx 는 그대로 쓴다.
            onError: (error) => {
                const { status } = error as { status?: unknown };
                throw new HttpError(
                    typeof status === 'number' && status >= 400 && status < 500
                        ? status
                        : 400,
                    `Invalid request body: ${error.message}`,
                );
            },
        }),
    );
    app.use(router.routes());
    app.use(router.allowedMethods());

    app.on('error', (error, ctx) => {
        console.error(`[ERROR] txId=${ctx?.state?.txId}`, error);
    });

    return app;
};
