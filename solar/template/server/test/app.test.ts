import assert from 'node:assert/strict';
import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, it } from 'node:test';
import Koa from 'koa';
import { Container } from 'typedi';
import { createApp } from '../src/app';
import { HttpError, errorHandler } from '../src/middlewares';

/**
 * 외부 의존성 없이 node:test + fetch 로 실제 HTTP 요청을 보내는 통합 테스트.
 */
let server: Server;
let baseUrl: string;

type Body = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: any;
    error?: { status: number; message: string; txId: string };
};

const request = (path: string, init?: Parameters<typeof fetch>[1]) =>
    fetch(`${baseUrl}${path}`, init);
const json = async (res: Response) => (await res.json()) as Body;
const postJson = (path: string, body: string) =>
    request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
    });

before(async () => {
    server = createApp({ rateLimitPerMinute: 20 }).listen(0);
    await new Promise((resolve) => {
        server.once('listening', resolve);
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
    server.close();
});

beforeEach(() => {
    // NOTE: in-memory repository 가 테스트 간에 공유되지 않도록 DI 컨테이너를 초기화한다.
    Container.reset();
});

describe('health', () => {
    it('GET /health', async () => {
        const res = await request('/health');
        assert.equal(res.status, 200);
        const { data } = await json(res);
        assert.equal(data.status, 'ok');
        assert.equal(typeof data.version, 'string');
        assert.equal(typeof data.commit, 'string');
    });

    it('is not rate limited', async () => {
        const results = await Promise.all(
            Array.from({ length: 30 }, () => request('/ping')),
        );
        assert.ok(results.every((r) => r.status === 200));
    });
});

describe('error format', () => {
    it('404 for unknown routes is JSON', async () => {
        const res = await request('/nope');
        assert.equal(res.status, 404);
        assert.equal((await json(res)).error?.message, 'Cannot GET /nope');
    });

    it('405 is JSON', async () => {
        const res = await request('/examples', { method: 'DELETE' });
        assert.equal(res.status, 405);
        assert.equal((await json(res)).error?.status, 405);
    });

    it('malformed JSON is 400, not 5xx', async () => {
        const res = await postJson('/examples', '{');
        assert.equal(res.status, 400);
        assert.match(
            (await json(res)).error?.message ?? '',
            /Invalid request body/,
        );
    });

    it('a too large body is 413, not 400', async () => {
        const res = await postJson(
            '/examples',
            JSON.stringify({ title: 'x'.repeat(1_100_000) }),
        );
        assert.equal(res.status, 413);
        assert.equal((await json(res)).error?.status, 413);
    });

    it('an unknown HTTP method is a JSON 501 with its message, not a logged 500', async () => {
        const logged: unknown[] = [];
        const original = console.error;
        console.error = (...args: unknown[]) => logged.push(args);
        try {
            const res = await request('/examples', { method: 'PROPFIND' });
            assert.equal(res.status, 501);
            assert.equal((await json(res)).error?.message, 'Not Implemented');
        } finally {
            console.error = original;
        }
        assert.equal(logged.length, 0);
    });

    it('lets the browser read rate limit headers (CORS expose)', async () => {
        const res = await request('/examples', {
            headers: { Origin: 'http://localhost:3000' },
        });
        const exposed = res.headers.get('access-control-expose-headers') ?? '';
        assert.match(exposed, /Retry-After/);
        assert.match(exposed, /Rate-Limit-Remaining/);
    });

    it('echoes a safe X-Request-Id and replaces an unsafe one', async () => {
        const safe = await request('/ping', {
            headers: { 'X-Request-Id': 'abc-123' },
        });
        assert.equal(safe.headers.get('x-request-id'), 'abc-123');
        const unsafe = await request('/ping', {
            headers: { 'X-Request-Id': 'bad id<script>' },
        });
        assert.match(
            unsafe.headers.get('x-request-id') ?? '',
            /^[0-9a-f-]{36}$/,
        );
    });
});

describe('examples', () => {
    it('creates and reads an example', async () => {
        const created = await postJson(
            '/examples',
            JSON.stringify({ title: ' hi ' }),
        );
        assert.equal(created.status, 201);
        const { data } = await json(created);
        assert.equal(data.title, 'hi');

        const found = await request(`/examples/${data.id}`);
        assert.equal((await json(found)).data.title, 'hi');
    });

    it('validates input', async () => {
        assert.equal((await postJson('/examples', '{"title":""}')).status, 400);
        assert.equal((await postJson('/examples', '{"title":1}')).status, 400);
        assert.equal((await request('/examples/abc')).status, 400);
        assert.equal((await request('/examples/999')).status, 404);
    });
});

describe('rate limit', () => {
    it('returns JSON 429 after the limit', async () => {
        const statuses = await Promise.all(
            Array.from({ length: 25 }, () => request('/examples')),
        );
        const limited = statuses.find((r) => r.status === 429);
        assert.ok(limited, 'expected a 429');
        assert.equal((await json(limited)).error?.status, 429);
    });
});

describe('production mode', () => {
    /** errorHandler 만 붙인 작은 앱에서 에러를 던져 본다. */
    const serve = async (thrown: unknown) => {
        const app = new Koa();
        app.silent = true;
        app.on('error', () => {});
        app.use(errorHandler({ isProduction: true }));
        app.use(() => {
            throw thrown;
        });
        const srv = app.listen(0);
        await new Promise((resolve) => {
            srv.once('listening', resolve);
        });
        const { port } = srv.address() as AddressInfo;
        try {
            const res = await fetch(`http://127.0.0.1:${port}/`);
            return { status: res.status, body: await json(res) };
        } finally {
            srv.close();
        }
    };

    it('hides unexpected 5xx messages', async () => {
        const res = await serve(new Error('db password=hunter2'));
        assert.equal(res.status, 500);
        assert.equal(res.body.error?.message, 'Internal Server Error');
    });

    it('hides upstream SDK errors and maps them to 502', async () => {
        const upstream = Object.assign(
            new Error('401 Incorrect API key sk-abc'),
            {
                status: 401,
            },
        );
        const res = await serve(upstream);
        assert.equal(res.status, 502);
        assert.equal(res.body.error?.message, 'Internal Server Error');
    });

    it('shows 4xx messages and deliberately exposed 5xx messages', async () => {
        assert.equal(
            (await serve(new HttpError(400, 'bad input'))).body.error?.message,
            'bad input',
        );
        assert.equal(
            (await serve(new HttpError(503, 'not configured', true))).body.error
                ?.message,
            'not configured',
        );
    });

    it('blocks cross-origin requests when CORS_ORIGIN is not set', async () => {
        const app = createApp({ isProduction: true }).listen(0);
        await new Promise((resolve) => {
            app.once('listening', resolve);
        });
        const { port } = app.address() as AddressInfo;
        try {
            const res = await fetch(`http://127.0.0.1:${port}/ping`, {
                headers: { Origin: 'https://evil.example' },
            });
            assert.equal(res.headers.get('access-control-allow-origin'), null);
        } finally {
            app.close();
        }
    });
});
