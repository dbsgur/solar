import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * 의존성 없는 최소 JWT (HS256) 구현.
 * - header 는 고정값만 허용한다. (`alg: none` / 다른 알고리즘으로 바꿔치기 방지)
 * - 서명 비교는 timingSafeEqual
 * 더 많은 기능(키 회전, aud/iss 등)이 필요해지면 `jose` 같은 라이브러리로 교체할 것.
 */
export interface TokenPayload {
    /** subject (user id) */
    sub: string;
    /** issued at (unix seconds) */
    iat: number;
    /** expires at (unix seconds) */
    exp: number;
}

const HEADER = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
).toString('base64url');

const sign = (data: string, secret: string) =>
    createHmac('sha256', secret).update(data).digest('base64url');

export function signToken(
    sub: string,
    secret: string,
    ttlSeconds: number,
    now = Date.now(),
): string {
    const iat = Math.floor(now / 1000);
    const payload: TokenPayload = { sub, iat, exp: iat + ttlSeconds };
    const data = `${HEADER}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}`;
    return `${data}.${sign(data, secret)}`;
}

/** 서명이 맞고 만료되지 않았으면 payload, 아니면 null */
export function verifyToken(
    token: string,
    secret: string,
    now = Date.now(),
): TokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    if (header !== HEADER) return null;

    const expected = Buffer.from(sign(`${header}.${body}`, secret));
    const actual = Buffer.from(signature);
    if (
        expected.length !== actual.length ||
        !timingSafeEqual(expected, actual)
    ) {
        return null;
    }

    let payload: Partial<TokenPayload>;
    try {
        payload = JSON.parse(
            Buffer.from(body, 'base64url').toString('utf-8'),
        ) as Partial<TokenPayload>;
    } catch {
        return null;
    }
    if (
        typeof payload.sub !== 'string' ||
        typeof payload.iat !== 'number' ||
        typeof payload.exp !== 'number' ||
        payload.exp <= Math.floor(now / 1000)
    ) {
        return null;
    }
    return payload as TokenPayload;
}
