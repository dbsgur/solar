import dotenv from 'dotenv';
import { Env, int, list, packageVersion, str } from './env';

dotenv.config();

/** 환경 변수 -> 타입 있는 설정. 형식이 틀린 값이 있으면 EnvError 를 던진다. */
export function loadConfig(env: Env = process.env) {
    const nodeEnv = str(env, 'NODE_ENV', 'development');
    return {
        env: nodeEnv,
        isProduction: nodeEnv === 'production',
        version: packageVersion(),
        commitHash: str(env, 'COMMIT_HASH', 'local'),
        port: int(env, 'PORT', 4000, { min: 1, max: 65535 }),
        /** 앞단 리버스 프록시 개수. 0 이면 X-Forwarded-* 를 신뢰하지 않는다. */
        trustProxy: int(env, 'TRUST_PROXY', 0, { min: 0, max: 10 }),
        corsOrigins: list(env, 'CORS_ORIGIN'),
        rateLimitPerMinute: int(env, 'RATE_LIMIT_PER_MINUTE', 100, { min: 1 }),
    } as const;
}

export type Config = ReturnType<typeof loadConfig>;

export const config: Config = loadConfig();
