import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadConfig } from '../src/config';
import { DEV_SECRET, EnvError } from '../src/config/env';

describe('config', () => {
    it('uses defaults when env is empty', () => {
        const config = loadConfig({ NODE_ENV: 'test' });
        assert.equal(config.port, 4000);
        assert.equal(config.trustProxy, 0);
        assert.equal(config.isProduction, false);
        assert.deepEqual(config.corsOrigins, []);
        assert.equal(config.commitHash, 'local');
    });

    it('is production unless NODE_ENV is development / test', () => {
        const secret = { AUTH_SECRET: 'x'.repeat(32) };
        assert.equal(loadConfig(secret).isProduction, true);
        assert.equal(
            loadConfig({ ...secret, NODE_ENV: 'staging' }).isProduction,
            true,
        );
        assert.equal(
            loadConfig({ NODE_ENV: 'development' }).isProduction,
            false,
        );
    });

    it('treats blank values as unset', () => {
        assert.equal(
            loadConfig({ NODE_ENV: 'test', PORT: '  ', TRUST_PROXY: '' }).port,
            4000,
        );
    });

    it('parses valid values', () => {
        const config = loadConfig({
            NODE_ENV: 'production',
            PORT: '8080',
            TRUST_PROXY: '1',
            CORS_ORIGIN: 'https://a.com, https://b.com,',
            COMMIT_HASH: 'abc123',
            AUTH_SECRET: 'x'.repeat(32),
        });
        assert.equal(config.isProduction, true);
        assert.equal(config.port, 8080);
        assert.equal(config.trustProxy, 1);
        assert.deepEqual(config.corsOrigins, [
            'https://a.com',
            'https://b.com',
        ]);
        assert.equal(config.commitHash, 'abc123');
    });

    [
        ['TRUST_PROXY', 'true'],
        ['TRUST_PROXY', '-1'],
        ['TRUST_PROXY', '-0'],
        ['PORT', 'abc'],
        ['PORT', '70000'],
        ['PORT', '0'],
        ['PORT', '3000.5'],
        ['RATE_LIMIT_PER_MINUTE', '0'],
        ['AUTH_TOKEN_TTL_SECONDS', String(31 * 86_400)],
    ].forEach(([name, value]) => {
        it(`rejects ${name}=${value}`, () => {
            assert.throws(
                () => loadConfig({ NODE_ENV: 'test', [name]: value }),
                (error: unknown) =>
                    error instanceof EnvError && error.message.includes(name),
            );
        });
    });

    describe('AUTH_SECRET', () => {
        it('falls back to a dev secret only when NODE_ENV is development / test', () => {
            const config = loadConfig({ NODE_ENV: 'development' });
            assert.equal(config.authSecretIsDefault, true);
            assert.ok(config.authSecret.length >= 32);
        });

        it('is required in production and when NODE_ENV is unset', () => {
            assert.throws(
                () => loadConfig({ NODE_ENV: 'production' }),
                /AUTH_SECRET/,
            );
            // NOTE: NODE_ENV 없이 node dist/index.js 로 띄운 서버가 공개된 개발용 키를 쓰면 안 된다.
            assert.throws(() => loadConfig({}), /AUTH_SECRET/);
        });

        it('rejects the public dev default outside development / test', () => {
            assert.throws(
                () =>
                    loadConfig({
                        NODE_ENV: 'production',
                        AUTH_SECRET: DEV_SECRET,
                    }),
                /AUTH_SECRET/,
            );
        });

        it('rejects short secrets without echoing them', () => {
            assert.throws(
                () =>
                    loadConfig({
                        NODE_ENV: 'test',
                        AUTH_SECRET: 'short-secret-value',
                    }),
                (error: unknown) =>
                    error instanceof EnvError &&
                    !error.message.includes('short-secret-value'),
            );
        });

        it('accepts a real secret', () => {
            const config = loadConfig({
                NODE_ENV: 'production',
                AUTH_SECRET: 'a'.repeat(64),
            });
            assert.equal(config.authSecretIsDefault, false);
        });
    });

    it('reads version from package.json', () => {
        const pkg = JSON.parse(
            readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8'),
        ) as { version: string };
        assert.equal(loadConfig({ NODE_ENV: 'test' }).version, pkg.version);
    });
});
