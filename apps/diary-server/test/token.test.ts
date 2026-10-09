import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import { signToken, verifyToken } from '../src/libs/token';

const SECRET = 's'.repeat(32);
const NOW = Date.UTC(2026, 0, 1);

const b64 = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');

describe('token', () => {
    it('round-trips sub / iat / exp', () => {
        const token = signToken('user-1', SECRET, 60, NOW);
        assert.deepEqual(verifyToken(token, SECRET, NOW), {
            sub: 'user-1',
            iat: NOW / 1000,
            exp: NOW / 1000 + 60,
        });
    });

    it('rejects expired tokens', () => {
        const token = signToken('user-1', SECRET, 60, NOW);
        assert.equal(verifyToken(token, SECRET, NOW + 59_000)?.sub, 'user-1');
        assert.equal(verifyToken(token, SECRET, NOW + 60_000), null);
    });

    it('rejects a wrong secret or a tampered payload', () => {
        const token = signToken('user-1', SECRET, 60, NOW);
        assert.equal(verifyToken(token, 'x'.repeat(32), NOW), null);
        const [header, , signature] = token.split('.');
        const forged = `${header}.${b64({ sub: 'admin', iat: 0, exp: 9e9 })}.${signature}`;
        assert.equal(verifyToken(forged, SECRET, NOW), null);
    });

    it('rejects alg=none and other headers', () => {
        const body = b64({ sub: 'admin', iat: 0, exp: 9e9 });
        assert.equal(
            verifyToken(
                `${b64({ alg: 'none', typ: 'JWT' })}.${body}.`,
                SECRET,
                NOW,
            ),
            null,
        );
    });

    it('rejects any header other than HS256/JWT even with a valid HMAC', () => {
        // 서명은 맞지만 header 를 바꾼 토큰: header 를 검사하지 않으면 통과해 버린다.
        const data = `${b64({ alg: 'HS512', typ: 'JWT' })}.${b64({ sub: 'admin', iat: 0, exp: 9e9 })}`;
        const signature = createHmac('sha256', SECRET)
            .update(data)
            .digest('base64url');
        assert.equal(verifyToken(`${data}.${signature}`, SECRET, NOW), null);
    });

    it('rejects malformed input', () => {
        ['', 'a.b', 'a.b.c.d', '...', 'not-a-token'].forEach((token) => {
            assert.equal(verifyToken(token, SECRET, NOW), null, token);
        });
    });
});
