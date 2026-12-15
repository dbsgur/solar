import Router from '@koa/router';
import KoaRatelimit from 'koa-ratelimit';
import { Container } from 'typedi';
import { config } from '../../config';
import { AuthState, requireAuth } from '../../middlewares';
import { AuthService } from '../../services/user/application/service';

const router = new Router({ prefix: '/auth' });

// NOTE: 비밀번호 대입 공격을 막기 위해 가입/로그인은 전역 제한보다 훨씬 낮게 제한한다.
//       프록시 뒤라면 TRUST_PROXY 를 꼭 맞출 것. 아니면 모든 사용자가 프록시 IP 하나의 한도를 나눠 쓴다.
const authRateLimitDb = new Map();
setInterval(() => authRateLimitDb.clear(), 10 * 60_000).unref();
const rateLimit = (action: 'signup' | 'login') =>
    KoaRatelimit({
        driver: 'memory',
        db: authRateLimitDb,
        duration: 60_000,
        max: config.authRateLimitPerMinute,
        throw: true,
        errorMessage: 'Too many attempts. Try again later.',
        // 가입과 로그인은 버킷을 따로 쓴다. (가입 직후 로그인이 막히지 않게)
        id: (ctx) => `auth:${action}:${ctx.ip}`,
    });

const credentials = (ctx: { request: { body?: unknown } }) =>
    (ctx.request.body ?? {}) as { email?: unknown; password?: unknown };

/** POST /auth/signup { email, password } -> 201 { data: { user, token } } */
router.post('/signup', rateLimit('signup'), async (ctx) => {
    const { email, password } = credentials(ctx);
    ctx.status = 201;
    ctx.body = {
        data: await Container.get(AuthService).signup(email, password),
    };
});

/** POST /auth/login { email, password } -> { data: { user, token } } */
router.post('/login', rateLimit('login'), async (ctx) => {
    const { email, password } = credentials(ctx);
    ctx.body = {
        data: await Container.get(AuthService).login(email, password),
    };
});

/** GET /auth/me (Authorization: Bearer <token>) -> { data: user } */
router.get('/me', requireAuth(config.authSecret), (ctx) => {
    const { userId } = ctx.state as AuthState;
    ctx.body = { data: Container.get(AuthService).me(userId) };
});

export { router as authRouter };
