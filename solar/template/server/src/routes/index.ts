import Router from '@koa/router';
import { authRouter } from './auth';
import { exampleRouter } from './example';

export { healthRouter } from './health';

export const router = new Router();

router.use(authRouter.routes(), authRouter.allowedMethods());
router.use(exampleRouter.routes(), exampleRouter.allowedMethods());
