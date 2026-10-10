import assert from 'node:assert/strict';
import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Container } from 'typedi';
import { createApp } from '../src/app';
import { config } from '../src/config';
import { signToken } from '../src/libs/token';

let server: Server;
let baseUrl: string;

type Body = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: any;
    error?: { status: number; message: string };
};

const json = async (res: Response) => (await res.json()) as Body;
const post = (path: string, body: unknown) =>
    fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
    });
const me = (token?: string) =>
    fetch(`${baseUrl}/auth/me`, {
        headers: token ? { authorization: `Bearer ${token}` } : {},
    });

const EMAIL = 'Solar@Example.com';
const PASSWORD = 'correct horse battery';

before(async () => {
    server = createApp().listen(0);
    await new Promise((resolve) => {
        server.once('listening', resolve);
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
    server.close();
});

beforeEach(() => {
    Container.reset();
});

// NOTE: 가입/로그인은 각각 IP 당 분당 AUTH_RATE_LIMIT_PER_MINUTE(기본 10) 회로 제한된다.
//       이 파일의 signup 호출, login 호출이 각각 그보다 작아야 한다. (429 테스트는 auth-rate-limit.test.ts)
describe('auth', () => {
    it('signs up, then reads /auth/me with the token', async () => {
        const res = await post('/auth/signup', {
            email: EMAIL,
            password: PASSWORD,
        });
        assert.equal(res.status, 201);
        const { data } = await json(res);
        assert.equal(data.user.email, 'solar@example.com');
        assert.equal(data.user.passwordHash, undefined);
        assert.equal(typeof data.token, 'string');

        const profile = await me(data.token);
        assert.equal(profile.status, 200);
        assert.deepEqual((await json(profile)).data, data.user);
    });

    it('rejects duplicate emails (case-insensitive) with 409', async () => {
        await post('/auth/signup', { email: EMAIL, password: PASSWORD });
        const res = await post('/auth/signup', {
            email: ' solar@EXAMPLE.com ',
            password: PASSWORD,
        });
        assert.equal(res.status, 409);
    });

    it('validates signup input with 400', async () => {
        const res = await post('/auth/signup', {
            email: 'not-an-email',
            password: 'short',
        });
        assert.equal(res.status, 400);
    });

    it('logs in, and uses the same 401 for a wrong password and an unknown email', async () => {
        await post('/auth/signup', { email: EMAIL, password: PASSWORD });

        const ok = await post('/auth/login', {
            email: EMAIL,
            password: PASSWORD,
        });
        assert.equal(ok.status, 200);
        assert.equal((await me((await json(ok)).data.token)).status, 200);

        const wrong = await post('/auth/login', {
            email: EMAIL,
            password: 'wrong password!',
        });
        const unknown = await post('/auth/login', {
            email: 'nobody@example.com',
            password: PASSWORD,
        });
        assert.equal(wrong.status, 401);
        assert.equal(unknown.status, 401);
        assert.equal(
            (await json(wrong)).error?.message,
            (await json(unknown)).error?.message,
        );
    });

    it('requires a valid, unexpired token for /auth/me', async () => {
        const missing = await me();
        assert.equal(missing.status, 401);
        assert.equal(missing.headers.get('www-authenticate'), 'Bearer');
        assert.equal((await json(missing)).error?.status, 401);

        assert.equal((await me('garbage')).status, 401);
        const expired = signToken(
            'someone',
            config.authSecret,
            60,
            Date.now() - 120_000,
        );
        assert.equal((await me(expired)).status, 401);
        const wrongKey = signToken('someone', 'k'.repeat(32), 60);
        assert.equal((await me(wrongKey)).status, 401);
    });

    it('returns 401 (with WWW-Authenticate) when the token user no longer exists', async () => {
        const token = signToken('deleted-user', config.authSecret, 60);
        const res = await me(token);
        assert.equal(res.status, 401);
        assert.equal(res.headers.get('www-authenticate'), 'Bearer');
    });

    it('rejects pathological emails fast (no regex backtracking)', async () => {
        const started = Date.now();
        const res = await post('/auth/signup', {
            email: `a@${'.'.repeat(100_000)}@`,
            password: PASSWORD,
        });
        assert.equal(res.status, 400);
        assert.ok(Date.now() - started < 1000, 'took too long');
    });

    it('treats NFC / NFD forms of the same password as equal', async () => {
        const nfc = '비밀번호입니다1'.normalize('NFC');
        const nfd = nfc.normalize('NFD');
        assert.notEqual(nfc, nfd);
        await post('/auth/signup', { email: 'ko@example.com', password: nfc });
        const res = await post('/auth/login', {
            email: 'ko@example.com',
            password: nfd,
        });
        assert.equal(res.status, 200);
    });
});
