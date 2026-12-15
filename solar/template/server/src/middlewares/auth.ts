import { Context, Next } from 'koa';
import { HttpError } from './error-handler';
import { verifyToken } from '../libs/token';

/** requireAuth 를 통과한 요청의 ctx.state */
export interface AuthState {
    userId: string;
}

/**
 * `Authorization: Bearer <token>` 을 검증하고 ctx.state.userId 를 채운다.
 * 토큰이 없거나 틀리거나 만료되면 401.
 */
export const requireAuth =
    (secret: string) => async (ctx: Context, next: Next) => {
        const match = /^Bearer\s+(\S+)$/i.exec(ctx.get('Authorization'));
        const payload = match ? verifyToken(match[1], secret) : null;
        if (!payload) {
            ctx.set('WWW-Authenticate', 'Bearer');
            throw new HttpError(401, 'Authentication required');
        }
        (ctx.state as AuthState).userId = payload.sub;
        await next();
    };
