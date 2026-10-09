import dotenv from 'dotenv';
import { DEV_SECRET, Env, int, list, packageVersion, secret, str } from './env';

dotenv.config();

/** 환경 변수 -> 타입 있는 설정. 형식이 틀린 값이 있으면 EnvError 를 던진다. */
export function loadConfig(env: Env = process.env) {
    const nodeEnv = str(env, 'NODE_ENV', 'development');
    const isProduction = nodeEnv === 'production';
    const authSecret = secret(env, 'AUTH_SECRET', { isProduction });
    return {
        env: nodeEnv,
        isProduction,
        version: packageVersion(),
        commitHash: str(env, 'COMMIT_HASH', 'local'),
        port: int(env, 'PORT', 4000, { min: 1, max: 65535 }),
        /** 앞단 리버스 프록시 개수. 0 이면 X-Forwarded-* 를 신뢰하지 않는다. */
        trustProxy: int(env, 'TRUST_PROXY', 0, { min: 0, max: 10 }),
        corsOrigins: list(env, 'CORS_ORIGIN'),
        rateLimitPerMinute: int(env, 'RATE_LIMIT_PER_MINUTE', 100, { min: 1 }),
        /** 토큰 서명 키 (HS256). `openssl rand -hex 32` 로 만든다. */
        authSecret,
        authSecretIsDefault: authSecret === DEV_SECRET,
        /** 토큰 유효 시간(초). 기본 1일 */
        authTokenTtlSeconds: int(env, 'AUTH_TOKEN_TTL_SECONDS', 86_400, {
            min: 60,
        }),
        /** 가입 / 로그인 요청 제한 (IP 당, 분) */
        authRateLimitPerMinute: int(env, 'AUTH_RATE_LIMIT_PER_MINUTE', 10, {
            min: 1,
        }),
    } as const;
}

export type Config = ReturnType<typeof loadConfig>;

export const config: Config = loadConfig();

if (config.authSecretIsDefault && config.env !== 'test') {
    console.warn(
        '⚠️  AUTH_SECRET 이 비어 있어 개발용 기본 키로 토큰을 서명합니다. (production 에서는 기동 실패)',
    );
}
