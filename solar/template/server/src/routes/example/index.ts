import Router from '@koa/router';
import { Container } from 'typedi';
import { HttpError } from '../../middlewares';
import { ExampleService } from '../../services/example/application/service';

const router = new Router({ prefix: '/examples' });

router.get('/', (ctx) => {
    ctx.body = { data: Container.get(ExampleService).list() };
});

router.get('/:id', (ctx) => {
    const id = Number(ctx.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, 'id must be a positive integer');
    }
    ctx.body = { data: Container.get(ExampleService).get(id) };
});

router.post('/', (ctx) => {
    const { title } = (ctx.request.body ?? {}) as { title?: unknown };
    ctx.status = 201;
    ctx.body = { data: Container.get(ExampleService).create(title) };
});

export { router as exampleRouter };
