import Router from '@koa/router';
import { diaryRouter } from './diary';

export { healthRouter } from './health';

export const router = new Router();

router.use(diaryRouter.routes(), diaryRouter.allowedMethods());
