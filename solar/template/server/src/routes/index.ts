import Router from '@koa/router';
import { exampleRouter } from './example';

export { healthRouter } from './health';

export const router = new Router();

router.use(exampleRouter.routes(), exampleRouter.allowedMethods());
