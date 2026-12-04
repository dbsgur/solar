import Router from '@koa/router';
import { exampleRouter } from './example';

export const router = new Router();

router.get('/ping', (ctx) => {
    ctx.body = 'pong';
});

router.get('/health', (ctx) => {
    ctx.body = { data: { status: 'ok', uptime: process.uptime() } };
});

router.use(exampleRouter.routes(), exampleRouter.allowedMethods());
