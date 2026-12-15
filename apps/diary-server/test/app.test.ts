import assert from 'node:assert/strict';
import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { after, afterEach, before, describe, it } from 'node:test';
import OpenAI from 'openai';
import { Container } from 'typedi';
import { createApp } from '../src/app';
import { OpenAIClient, toHttpError } from '../src/libs/openai';
import { HttpError } from '../src/middlewares';

// NOTE: test 스크립트가 OPENAI_API_KEY= 로 실행하므로 .env 에 키가 있어도 실제 OpenAI 를 호출하지 않는다.
// (dotenv 는 이미 설정된 환경변수를 덮어쓰지 않음)

type Body = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: any;
    error?: { status: number; message: string; txId: string };
};

let server: Server;
let baseUrl: string;

const postJson = (path: string, body: string) =>
    fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
    });
const json = async (res: Response) => (await res.json()) as Body;

before(async () => {
    server = createApp({ rateLimitPerMinute: 100 }).listen(0);
    await new Promise((resolve) => {
        server.once('listening', resolve);
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
    server.close();
});

describe('diary-server', () => {
    it('GET /health', async () => {
        const res = await fetch(`${baseUrl}/health`);
        assert.equal(res.status, 200);
        const { data } = (await res.json()) as {
            data: { status: string; version: string; commit: string };
        };
        assert.equal(data.status, 'ok');
        assert.equal(data.version, '1.0.0');
    });

    it('validates the diary before calling OpenAI', async () => {
        const res = await postJson('/diary/chat', '{}');
        assert.equal(res.status, 400);
        assert.equal((await json(res)).error?.message, 'diary is required');
    });

    it('malformed JSON is 400', async () => {
        const res = await postJson('/diary/chat', '{');
        assert.equal(res.status, 400);
    });

    it('returns 503 when OPENAI_API_KEY is missing', async () => {
        const res = await postJson(
            '/diary/chat',
            JSON.stringify({ diary: 'hi' }),
        );
        assert.equal(res.status, 503);
        assert.equal(
            (await json(res)).error?.message,
            'OPENAI_API_KEY is not configured',
        );
    });
});

describe('diary input', () => {
    it('rejects an unknown style instead of silently using poem', async () => {
        const res = await postJson(
            '/diary/chat',
            JSON.stringify({ diary: 'hi', style: 'song' }),
        );
        assert.equal(res.status, 400);
    });
});

describe('OpenAI errors', () => {
    afterEach(() => {
        Container.reset();
    });

    it('maps SDK errors to safe HttpErrors', () => {
        const timeout = toHttpError(new OpenAI.APIConnectionTimeoutError());
        assert.ok(timeout instanceof HttpError && timeout.status === 504);
        const down = toHttpError(
            new OpenAI.APIConnectionError({ message: 'Connection error.' }),
        );
        assert.ok(down instanceof HttpError && down.status === 502);
        const policy = toHttpError(
            OpenAI.APIError.generate(
                400,
                { error: { code: 'content_policy_violation' } },
                'Your request was rejected',
                {},
            ),
        );
        assert.ok(policy instanceof HttpError && policy.status === 422);
        const other = new Error('boom');
        assert.equal(toHttpError(other), other);
    });

    it('logs partial image failures but still returns the successful ones', async () => {
        let call = 0;
        Container.set(OpenAIClient, {
            createImage: async () => {
                call += 1;
                if (call === 1) throw new Error('upstream failed');
                return `https://img/${call}`;
            },
        } as unknown as OpenAIClient);
        const warned: unknown[] = [];
        const original = console.warn;
        console.warn = (...args: unknown[]) => warned.push(args);
        try {
            const res = await postJson(
                '/diary/images',
                JSON.stringify({ diary: 'hi' }),
            );
            assert.equal(res.status, 201);
            assert.deepEqual((await json(res)).data, [
                'https://img/2',
                'https://img/3',
            ]);
        } finally {
            console.warn = original;
        }
        assert.equal(warned.length, 1);
    });
});
