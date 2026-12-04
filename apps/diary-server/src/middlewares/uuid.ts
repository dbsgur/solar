import { randomUUID } from 'crypto';
import { Context, Next } from 'koa';

const VALID_REQUEST_ID = /^[\w-]{1,64}$/;

/**
 * 요청마다 트랜잭션 ID를 발급하고, 응답 헤더(X-Request-Id)로도 내려준다.
 * 클라이언트가 보낸 X-Request-Id 는 형식이 안전할 때만 이어받는다. (로그 인젝션 방지)
 */
export const uuidMiddleware = async (ctx: Context, next: Next) => {
    const incoming = ctx.get('x-request-id');
    const txId = VALID_REQUEST_ID.test(incoming) ? incoming : randomUUID();
    ctx.state.txId = txId;
    ctx.set('X-Request-Id', txId);
    await next();
};
