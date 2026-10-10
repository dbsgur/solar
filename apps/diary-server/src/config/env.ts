import { readFileSync } from 'node:fs';
import path from 'node:path';

export type Env = Record<string, string | undefined>;

/** 잘못된 환경 변수. 서버를 띄우지 않고 바로 종료하도록 시작 시점에 던진다. */
export class EnvError extends Error {
    constructor(name: string, raw: string, expected: string) {
        super(`Invalid env ${name}="${raw}": expected ${expected}`);
        this.name = 'EnvError';
    }
}

const raw = (env: Env, name: string) => {
    const value = env[name]?.trim();
    return value === undefined || value === '' ? undefined : value;
};

/**
 * 정수 환경 변수. 비어 있으면 fallback, 형식이 틀리면 EnvError.
 * NOTE: 예전처럼 조용히 fallback 으로 바꾸면 `TRUST_PROXY=true` 같은 설정 실수가
 *       운영에서야 드러난다. (모든 요청이 프록시 IP 하나로 rate limit 등)
 */
export function int(
    env: Env,
    name: string,
    fallback: number,
    { min = 0, max = Number.MAX_SAFE_INTEGER } = {},
): number {
    const value = raw(env, name);
    if (value === undefined) return fallback;
    const parsed = Number(value);
    // NOTE: 음수가 필요한 설정은 없다. ('-0' 같은 값도 막는다)
    if (!/^\d+$/.test(value) || parsed < min || parsed > max) {
        throw new EnvError(name, value, `an integer between ${min} and ${max}`);
    }
    return parsed;
}

export function str(env: Env, name: string, fallback: string): string {
    return raw(env, name) ?? fallback;
}

/** 개발용 기본 secret. production 에서는 절대 쓰이지 않는다. (아래 secret() 참고) */
export const DEV_SECRET =
    'insecure-development-secret-do-not-use-in-production';

/**
 * 서명 키 같은 비밀값. 비어 있으면 EnvError (기본값으로 조용히 뜨지 않게).
 * allowDevDefault(NODE_ENV 가 명시적으로 development / test)일 때만 비어 있으면 DEV_SECRET 을 쓴다.
 * NOTE: NODE_ENV 없이 `node dist/index.js` 로 띄운 서버가 공개된 키로 서명하는 일을 막는다.
 * NOTE: 에러 메시지에 실제 값을 남기지 않는다.
 */
export function secret(
    env: Env,
    name: string,
    {
        allowDevDefault,
        minLength = 32,
    }: { allowDevDefault: boolean; minLength?: number },
): string {
    const value = raw(env, name);
    if (value === undefined) {
        if (!allowDevDefault) {
            throw new EnvError(
                name,
                '',
                `a secret of at least ${minLength} characters (required unless NODE_ENV is development / test)`,
            );
        }
        return DEV_SECRET;
    }
    if (value === DEV_SECRET && !allowDevDefault) {
        throw new EnvError(
            name,
            '***',
            'a real secret, not the public dev default',
        );
    }
    if (value.length < minLength) {
        throw new EnvError(name, '***', `at least ${minLength} characters`);
    }
    return value;
}

/** 콤마로 구분된 목록 */
export function list(env: Env, name: string): string[] {
    return (raw(env, name) ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

/**
 * package.json 의 version. src/config, dist/config 어느 쪽에서 실행해도 같은 깊이다.
 * dist 만 복사한 배포처럼 package.json 이 없으면 npm_package_version (yarn/npm 실행 시) 으로 대신한다.
 */
export function packageVersion(): string {
    try {
        const pkg = JSON.parse(
            readFileSync(
                path.resolve(__dirname, '../../package.json'),
                'utf-8',
            ),
        ) as { version?: string };
        if (pkg.version) return pkg.version;
    } catch {
        // 아래 fallback
    }
    const fallback = process.env.npm_package_version;
    if (!fallback) {
        console.warn(
            '⚠️  package.json 을 찾지 못해 /health 의 version 이 0.0.0 으로 표시됩니다.',
        );
    }
    return fallback ?? '0.0.0';
}
