import dotenv from 'dotenv';
import { Env, int, list, packageVersion, str } from './env';

// NOTE: 테스트는 개발자의 .env (RATE_LIMIT_PER_MINUTE 등)에 영향받지 않게 읽지 않는다.
if (process.env.NODE_ENV !== 'test') dotenv.config();

/** 환경 변수 -> 타입 있는 설정. 형식이 틀린 값이 있으면 EnvError 를 던진다. */
export function loadConfig(env: Env = process.env) {
    // NOTE: NODE_ENV 가 없거나 모르는 값(staging 등)이면 production 처럼 안전하게 동작한다.
    //       (에러 메시지 숨김, CORS_ORIGIN 미설정 시 cross-origin 차단)
    const nodeEnv = str(env, 'NODE_ENV', 'production');
    return {
        env: nodeEnv,
        isProduction: !['development', 'test'].includes(nodeEnv),
        version: packageVersion(),
        commitHash: str(env, 'COMMIT_HASH', 'local'),
        port: int(env, 'PORT', 4000, { min: 1, max: 65535 }),
        /** 앞단 리버스 프록시 개수. 0 이면 X-Forwarded-* 를 신뢰하지 않는다. */
        trustProxy: int(env, 'TRUST_PROXY', 0, { min: 0, max: 10 }),
        corsOrigins: list(env, 'CORS_ORIGIN'),
        // NOTE: OpenAI 호출은 유료이므로 기본 제한을 낮게 둔다.
        rateLimitPerMinute: int(env, 'RATE_LIMIT_PER_MINUTE', 30, { min: 1 }),
        imageRateLimitPerMinute: int(env, 'IMAGE_RATE_LIMIT_PER_MINUTE', 3, {
            min: 1,
        }),
        openai: {
            apiKey: str(env, 'OPENAI_API_KEY', ''),
            chatModel: str(env, 'OPENAI_CHAT_MODEL', 'gpt-4o-mini'),
        },
    } as const;
}

export type Config = ReturnType<typeof loadConfig>;

export const config: Config = loadConfig();
