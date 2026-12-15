import assert from 'node:assert/strict';
import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { after, before, it } from 'node:test';
import { createApp } from '../src/app';
import { config } from '../src/config';

let server: Server;
let baseUrl: string;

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

it('rate limits login attempts per IP with a JSON 429', async () => {
    const attempt = () =>
        fetch(`${baseUrl}/auth/login`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ email: 'a@b.co', password: 'wrong-pass' }),
        });
    const statuses: number[] = [];
    for (let i = 0; i < config.authRateLimitPerMinute; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        statuses.push((await attempt()).status);
    }
    assert.ok(statuses.every((status) => status === 401));
    const last = await attempt();
    assert.equal(last.status, 429);
    assert.equal(
        ((await last.json()) as { error: { status: number } }).error.status,
        429,
    );

    // 가입은 버킷이 따로라서 막히지 않는다.
    const signup = await fetch(`${baseUrl}/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'new@b.co', password: 'password123' }),
    });
    assert.equal(signup.status, 201);
});
