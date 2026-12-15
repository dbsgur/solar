import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadConfig } from '../src/config';
import { EnvError } from '../src/config/env';

describe('config', () => {
    it('uses defaults when env is empty', () => {
        const config = loadConfig({});
        assert.equal(config.port, 4000);
        assert.equal(config.trustProxy, 0);
        // NOTE: NODE_ENV 가 없으면 production 처럼 안전하게 (에러 메시지 숨김 / CORS 차단)
        assert.equal(config.isProduction, true);
        assert.equal(loadConfig({ NODE_ENV: 'staging' }).isProduction, true);
        assert.equal(
            loadConfig({ NODE_ENV: 'development' }).isProduction,
            false,
        );
        assert.deepEqual(config.corsOrigins, []);
        assert.equal(config.commitHash, 'local');
    });

    it('treats blank values as unset', () => {
        assert.equal(loadConfig({ PORT: '  ', TRUST_PROXY: '' }).port, 4000);
    });

    it('parses valid values', () => {
        const config = loadConfig({
            NODE_ENV: 'production',
            PORT: '8080',
            TRUST_PROXY: '1',
            CORS_ORIGIN: 'https://a.com, https://b.com,',
            COMMIT_HASH: 'abc123',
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
    ].forEach(([name, value]) => {
        it(`rejects ${name}=${value}`, () => {
            assert.throws(
                () => loadConfig({ [name]: value }),
                (error: unknown) =>
                    error instanceof EnvError && error.message.includes(name),
            );
        });
    });

    it('reads version from package.json', () => {
        const pkg = JSON.parse(
            readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8'),
        ) as { version: string };
        assert.equal(loadConfig({}).version, pkg.version);
    });
});
