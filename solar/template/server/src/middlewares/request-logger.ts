import { Context, Next } from 'koa';

export const requestLoggerMiddleware = async (ctx: Context, next: Next) => {
    const start = Date.now();
    try {
        await next();
    } finally {
        const duration = Date.now() - start;
        console.log(
            `[${ctx.method} ${ctx.status}] ${ctx.url} - ${duration}ms (txId: ${ctx.state.txId})`,
        );
    }
};
