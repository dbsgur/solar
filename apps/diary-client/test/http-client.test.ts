import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { AxiosAdapter, AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { httpClient } from '~libs/http-client';

/** 실제 네트워크 대신 응답을 돌려주는 axios adapter. 받은 요청 config 를 기록한다. */
const mockAdapter = (status: number, data: unknown) => {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config);
    const response: AxiosResponse = { data, status, statusText: '', headers: {}, config };
    if (status >= 400) {
      throw new AxiosError(
        `Request failed with status code ${status}`,
        AxiosError.ERR_BAD_RESPONSE,
        config,
        null,
        response,
      );
    }
    return response;
  };
  return { adapter, calls };
};

// NOTE: httpClient 는 싱글톤이라 테스트가 실패해도 다음 테스트로 토큰이 새지 않게 초기화한다.
afterEach(() => {
  httpClient.setAuthorization('');
});

describe('httpClient', () => {
  it('unwraps the { data } envelope', async () => {
    const { adapter, calls } = mockAdapter(200, { data: { id: 1 } });
    assert.deepEqual(await httpClient.get('/examples/1', { adapter }), { id: 1 });
    assert.equal(calls[0].baseURL, 'http://api.test');
    assert.equal(calls[0].url, '/examples/1');
  });

  it('sends the body on post / patch', async () => {
    const { adapter, calls } = mockAdapter(200, { data: 'ok' });
    assert.equal(await httpClient.post('/a', { title: 't' }, { adapter }), 'ok');
    assert.equal(await httpClient.patch('/a', { title: 'u' }, { adapter }), 'ok');
    assert.deepEqual(
      calls.map((c) => [c.method, JSON.parse(c.data as string)]),
      [
        ['post', { title: 't' }],
        ['patch', { title: 'u' }],
      ],
    );
  });

  it('raw() returns the body as-is', async () => {
    const { adapter } = mockAdapter(200, 'pong');
    assert.equal(await httpClient.raw({ url: '/ping', adapter }), 'pong');
  });

  it("lifts the server's { error: { message } } into Error.message", async () => {
    const { adapter } = mockAdapter(404, {
      error: { status: 404, message: 'Example 1 not found' },
    });
    await assert.rejects(httpClient.get('/examples/1', { adapter }), (error: AxiosError) => {
      assert.equal(error.message, 'Example 1 not found');
      assert.equal(error.response?.status, 404);
      return true;
    });
  });

  it('keeps the axios message when the body has no error message', async () => {
    const { adapter } = mockAdapter(502, '<html>Bad Gateway</html>');
    await assert.rejects(httpClient.get('/x', { adapter }), /status code 502/);
  });

  it('adds Authorization only after setAuthorization()', async () => {
    const { adapter, calls } = mockAdapter(200, { data: null });
    await httpClient.get('/me', { adapter });
    assert.equal(httpClient.hasAuthorization(), false);
    httpClient.setAuthorization('Bearer token');
    await httpClient.get('/me', { adapter });
    assert.equal(calls[0].headers.Authorization, undefined);
    assert.equal(calls[1].headers.Authorization, 'Bearer token');
  });
});
