import Router from '@koa/router';
import { config } from '../config';

export const healthRouter = new Router();

healthRouter.get('/ping', (ctx) => {
    ctx.body = 'pong';
});

// NOTE: 배포 후 어떤 버전이 떠 있는지 확인할 수 있도록 version / commit 을 같이 내려준다.
healthRouter.get('/health', (ctx) => {
    ctx.body = {
        data: {
            status: 'ok',
            uptime: process.uptime(),
            version: config.version,
            commit: config.commitHash,
        },
    };
});
