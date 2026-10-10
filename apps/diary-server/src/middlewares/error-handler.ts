import { Context, Next } from 'koa';
import { config } from '../config';

export class HttpError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly expose = status < 500,
    ) {
        super(message);
    }
}

export const errorHandlerMiddleware = async (ctx: Context, next: Next) => {
    try {
        await next();
        // NOTE: 라우트 미매칭(404), allowedMethods(405) 처럼 body 없이 끝난 에러 응답도
        // Koa 기본 text 대신 JSON 에러 포맷으로 맞춘다.
        if (ctx.status >= 400 && ctx.body == null) {
            const message =
                ctx.status === 404
                    ? `Cannot ${ctx.method} ${ctx.path}`
                    : ctx.message;
            throw new HttpError(ctx.status, message);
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
        const expose = trusted && error.expose !== false && status < 500;
        ctx.status = status;
        // NOTE: RFC 9110: 401 응답에는 WWW-Authenticate 가 있어야 한다.
        if (status === 401 && !ctx.response.get('WWW-Authenticate')) {
            ctx.set('WWW-Authenticate', 'Bearer');
        }
        ctx.body = {
            error: {
                status,
                message:
                    expose || !config.isProduction
                        ? error.message
                        : 'Internal Server Error',
                txId: ctx.state.txId,
            },
        };
        if (status >= 500) ctx.app.emit('error', error, ctx);
    }
};
