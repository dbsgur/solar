import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { apiGet } from '@/lib/api';

const respond =
  (status: number, body: unknown, calls: string[] = []): typeof fetch =>
  async (input) => {
    calls.push(String(input));
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  };

afterEach(() => {
  delete process.env.API_URL;
});

describe('apiGet', () => {
  it('unwraps { data } and uses API_URL', async () => {
    process.env.API_URL = 'http://api.test';
    const calls: string[] = [];
    const result = await apiGet('/health', {
      fetcher: respond(200, { data: { status: 'ok' } }, calls),
    });
    assert.deepEqual(result, { ok: true, data: { status: 'ok' } });
    assert.deepEqual(calls, ['http://api.test/health']);
  });

  it("returns the server's error message", async () => {
    const result = await apiGet('/x', {
      fetcher: respond(404, { error: { status: 404, message: 'Cannot GET /x' } }),
    });
    assert.deepEqual(result, { ok: false, error: 'Cannot GET /x' });
  });

  it('does not throw on a non-JSON body or a network error', async () => {
    assert.deepEqual(await apiGet('/x', { fetcher: respond(502, '<html>Bad Gateway</html>') }), {
      ok: false,
      error: 'HTTP 502',
    });
    const down: typeof fetch = async () => {
      throw new TypeError('fetch failed');
    };
    assert.deepEqual(await apiGet('/x', { fetcher: down }), { ok: false, error: 'fetch failed' });
  });

  it('times out instead of hanging the page render', async () => {
    const hang: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    const started = Date.now();
    const result = await apiGet('/slow', { fetcher: hang, timeoutMs: 50 });
    assert.equal(result.ok, false);
    assert.ok(Date.now() - started < 1000);
  });
});
