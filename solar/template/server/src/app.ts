import 'reflect-metadata';
import cors from '@koa/cors';
import Koa from 'koa';
import { koaBody } from 'koa-body';
import KoaRatelimit from 'koa-ratelimit';
import { config } from './config';
import {
    errorHandlerMiddleware,
    requestLoggerMiddleware,
    uuidMiddleware,
} from './middlewares';
import { router } from './routes';

export const createApp = () => {
    const app = new Koa();
    // NOTE: 리버스 프록시(nginx 등) 뒤라면 TRUST_PROXY=<프록시 개수> 로 설정한다.
    // maxIpsCount 를 제한해야 클라이언트가 위조한 X-Forwarded-For 로 rate limit 을 우회하지 못한다.
    app.proxy = config.trustProxy > 0;
    app.maxIpsCount = config.trustProxy;

    app.use(uuidMiddleware);
    app.use(requestLoggerMiddleware);
    app.use(errorHandlerMiddleware);
    app.use(
        cors({
            origin: (ctx) => {
                const origin = ctx.get('Origin');
                // NOTE: CORS_ORIGIN 미설정 시 개발 환경에서만 모든 origin 허용
                if (config.corsOrigins.length === 0) {
                    return config.isProduction ? '' : origin || '*';
                }
                return config.corsOrigins.includes(origin) ? origin : '';
            },
            exposeHeaders: ['X-Request-Id'],
        }),
    );
    app.use(
        KoaRatelimit({
            driver: 'memory',
            db: new Map(),
            duration: 60_000,
            max: config.rateLimitPerMinute,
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
    app.use(koaBody({ jsonLimit: '1mb', formLimit: '1mb', textLimit: '1mb' }));
    app.use(router.routes());
    app.use(router.allowedMethods());

    app.on('error', (error, ctx) => {
        console.error(`[ERROR] txId=${ctx?.state?.txId}`, error);
    });

    return app;
};
