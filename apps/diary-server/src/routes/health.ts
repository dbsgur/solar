import Router from '@koa/router';

export const healthRouter = new Router();

healthRouter.get('/ping', (ctx) => {
    ctx.body = 'pong';
});

healthRouter.get('/health', (ctx) => {
    ctx.body = { data: { status: 'ok', uptime: process.uptime() } };
});
