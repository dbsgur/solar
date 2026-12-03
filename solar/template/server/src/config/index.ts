import dotenv from 'dotenv';

dotenv.config();

const toNumber = (value: string | undefined, fallback: number) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const config = {
    env: process.env.NODE_ENV ?? 'development',
    isProduction: process.env.NODE_ENV === 'production',
    port: toNumber(process.env.PORT, 4000),
    /** 앞단 리버스 프록시 개수. 0 이면 X-Forwarded-* 를 신뢰하지 않는다. */
    trustProxy: Number(process.env.TRUST_PROXY ?? 0) || 0,
    corsOrigins: (process.env.CORS_ORIGIN ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    rateLimitPerMinute: toNumber(process.env.RATE_LIMIT_PER_MINUTE, 100),
} as const;
