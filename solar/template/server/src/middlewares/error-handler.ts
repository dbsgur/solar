import { Context, Next } from 'koa';
import { config } from '../config';

export class HttpError extends Error {
    /**
     * @param expose 메시지를 클라이언트에 보여줄지. 기본은 4xx 만.
     *   5xx 라도 의도한 응답(예: 503 "설정 안 됨")이면 true 로 주면 production 에서도 메시지를 보여주고 에러 로그를 남기지 않는다.
     */
    constructor(
        public readonly status: number,
        message: string,
        public readonly expose = status < 500,
    ) {
        super(message);
    }
}

export interface ErrorHandlerOptions {
    /** true 면 의도하지 않은 에러(5xx)의 메시지를 숨긴다. */
    isProduction?: boolean;
}

export const errorHandler =
    ({ isProduction = config.isProduction }: ErrorHandlerOptions = {}) =>
    async (ctx: Context, next: Next) => {
        try {
            await next();
            // NOTE: 라우트 미매칭(404), allowedMethods(405) 처럼 body 없이 끝난 에러 응답도
            // Koa 기본 text 대신 JSON 에러 포맷으로 맞춘다.
            if (ctx.status >= 400 && ctx.body == null) {
                const message =
                    ctx.status === 404
                        ? `Cannot ${ctx.method} ${ctx.path}`
                        : ctx.message;
                // NOTE: 501(모르는 HTTP method)은 클라이언트 요청 문제라 메시지를 보여주고 에러 로그를 남기지 않는다.
                throw new HttpError(
                    ctx.status,
                    message,
                    ctx.status < 500 || ctx.status === 501,
                );
            }
        } catch (err: unknown) {
            const error = err as Error & { status?: unknown; expose?: unknown };
            // NOTE: status / message 는 우리가 만든 HttpError 나 koa(http-errors) 에러만 신뢰한다.
            // 외부 SDK 에러(OpenAI, axios 등)의 status 를 그대로 내보내면 내부 정보가 새어나간다.
            const trusted =
                err instanceof HttpError || typeof error.expose === 'boolean';
            let status = 500;
            if (
                trusted &&
                typeof error.status === 'number' &&
                error.status >= 400
            ) {
                status = error.status;
            } else if (!trusted && typeof error.status === 'number') {
                status = 502; // upstream 실패
            }
            const expose =
                trusted &&
                (status < 500 ? error.expose !== false : error.expose === true);
            ctx.status = status;
            // NOTE: RFC 9110: 401 응답에는 WWW-Authenticate 가 있어야 한다.
            if (status === 401 && !ctx.response.get('WWW-Authenticate')) {
                ctx.set('WWW-Authenticate', 'Bearer');
            }
            ctx.body = {
                error: {
                    status,
                    message:
                        expose || !isProduction
                            ? error.message
                            : 'Internal Server Error',
                    txId: ctx.state.txId,
                },
            };
            if (status >= 500 && !expose) ctx.app.emit('error', error, ctx);
        }
    };

export const errorHandlerMiddleware = errorHandler();
