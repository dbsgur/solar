import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { QueryObserver } from '@tanstack/react-query';
import { AxiosAdapter, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { authToken } from '~libs/auth';
import { httpClient } from '~libs/http-client';
import { queryClient } from '~libs/react-query';

/** localStorage + window 이벤트의 최소 구현 */
class MemoryStorage {
  map = new Map<string, string>();

  getItem(key: string) {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }

  removeItem(key: string) {
    this.map.delete(key);
  }

  clear() {
    this.map.clear();
  }
}

type Listener = (event: { key: string | null }) => void;
const g = globalThis as { window?: unknown };
let local: MemoryStorage;
let storageListeners: Listener[];

/** 응답 status 를 정하고, 받은 요청의 Authorization 헤더를 기록하는 adapter */
const respond = (status: number) => {
  const seen: unknown[] = [];
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    seen.push(config.headers.Authorization);
    const response = { data: { data: 'ok' }, status, statusText: '', headers: {}, config };
    if (status >= 400) {
      throw new AxiosError('failed', AxiosError.ERR_BAD_RESPONSE, config, null, response);
    }
    return response;
  };
  return { adapter, seen };
};

beforeEach(() => {
  local = new MemoryStorage();
  storageListeners = [];
  g.window = {
    localStorage: local,
    sessionStorage: new MemoryStorage(),
    addEventListener: (type: string, listener: Listener) => {
      if (type === 'storage') storageListeners.push(listener);
    },
  };
});

afterEach(() => {
  authToken.set(null);
  delete g.window;
});

describe('authToken', () => {
  it('restores a saved token into httpClient on init()', async () => {
    local.setItem('auth.token', 'saved');
    authToken.init();
    const { adapter, seen } = respond(200);
    await httpClient.get('/me', { adapter });
    assert.equal(seen[0], 'Bearer saved');
  });

  it('persists, notifies subscribers, and clears', () => {
    authToken.init();
    let calls = 0;
    const unsubscribe = authToken.subscribe(() => {
      calls += 1;
    });
    authToken.set('t1');
    assert.equal(local.getItem('auth.token'), 't1');
    assert.equal(authToken.get(), 't1');
    authToken.set(null);
    assert.equal(local.getItem('auth.token'), null);
    unsubscribe();
    authToken.set('t2');
    assert.equal(calls, 2);
  });

  it('logs out when an authenticated request gets 401', async () => {
    authToken.init();
    authToken.set('expired');
    await assert.rejects(httpClient.get('/me', { adapter: respond(401).adapter }));
    assert.equal(authToken.get(), null);
    assert.equal(httpClient.hasAuthorization(), false);
  });

  it('does not log out on a 401 without a token (e.g. wrong password on /auth/login)', async () => {
    authToken.init();
    let calls = 0;
    authToken.subscribe(() => {
      calls += 1;
    });
    await assert.rejects(httpClient.post('/auth/login', {}, { adapter: respond(401).adapter }));
    // 토큰 없이 받은 401 은 로그아웃 이벤트를 만들지 않는다.
    assert.equal(calls, 0);
    authToken.set('kept');
    await assert.rejects(httpClient.get('/x', { adapter: respond(403).adapter }));
    assert.equal(authToken.get(), 'kept');
    assert.equal(calls, 1);
  });

  it('ignores a late 401 from a request sent with an older token', async () => {
    authToken.init();
    authToken.set('old');
    // 401 응답이 늦게 도착하는 사이에 새 토큰으로 다시 로그인한다.
    const slow: AxiosAdapter = async (config) => {
      authToken.set('new');
      throw new AxiosError('expired', AxiosError.ERR_BAD_RESPONSE, config, null, {
        data: null,
        status: 401,
        statusText: '',
        headers: {},
        config,
      });
    };
    await assert.rejects(httpClient.get('/slow', { adapter: slow }));
    assert.equal(authToken.get(), 'new');
  });

  it('sends the token only to the API origin', async () => {
    authToken.init();
    authToken.set('secret-token');
    const { adapter, seen } = respond(200);
    await httpClient.raw({ url: '/relative', adapter });
    await httpClient.raw({ url: 'http://api.test/absolute', adapter });
    await httpClient.raw({ url: 'https://evil.example/steal', adapter });
    await httpClient.raw({ url: '//evil.example/steal', adapter });
    assert.deepEqual(seen, ['Bearer secret-token', 'Bearer secret-token', undefined, undefined]);
  });

  it('does not trust a per-request baseURL or browser-normalized paths', async () => {
    authToken.init();
    authToken.set('secret-token');
    const { adapter, seen } = respond(200);
    await httpClient.raw({ baseURL: 'https://other.example', url: '/x', adapter });
    await httpClient.raw({
      baseURL: 'https://other.example',
      url: 'https://other.example/x',
      adapter,
    });
    await httpClient.raw({ baseURL: '', url: '/\\evil.example/x', adapter });
    await httpClient.raw({ baseURL: '', url: ' //evil.example/x', adapter });
    assert.deepEqual(seen, [undefined, undefined, undefined, undefined]);
  });

  it('keeps the UI token and the sent token in sync even if storage changes without an event', async () => {
    authToken.init();
    authToken.set('token-a');
    local.setItem('auth.token', 'token-b'); // 같은 탭에서 storage.clearAll() 등 (storage 이벤트 없음)
    const { adapter, seen } = respond(200);
    await httpClient.get('/me', { adapter });
    assert.equal(authToken.get(), 'token-a');
    assert.equal(seen[0], 'Bearer token-a');
  });

  it('refetches a query a screen is showing instead of leaving it detached', async () => {
    authToken.init();
    let user = 'a';
    const observer = new QueryObserver(queryClient, {
      queryKey: ['diaries'],
      queryFn: async () => `${user}'s diaries`,
      staleTime: Infinity,
    });
    const seen: unknown[] = [];
    const unsubscribe = observer.subscribe((result) => seen.push(result.data));
    await observer.refetch();
    user = 'b';
    authToken.set('token-b');
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
    // 화면(observer)이 실제로 새 유저 데이터를 받는다.
    assert.equal(observer.getCurrentResult().data, "b's diaries");
    assert.equal(seen.includes("b's diaries"), true);
    unsubscribe();
    queryClient.clear();
  });

  it("drops the previous user's cached queries whenever the token changes", () => {
    authToken.init();
    queryClient.setQueryData(['diaries'], ['user-a diary']);
    queryClient.setQueryData(['auth', 'me', 'token-b'], { email: 'b' });
    authToken.set('token-b');
    assert.equal(queryClient.getQueryData(['diaries']), undefined);
    assert.deepEqual(queryClient.getQueryData(['auth', 'me', 'token-b']), { email: 'b' });
    queryClient.setQueryData(['diaries'], ['user-b diary']);
    // 401 자동 로그아웃 / 다른 탭 로그아웃도 같은 경로
    local.removeItem('auth.token');
    storageListeners.forEach((listener) => listener({ key: 'auth.token' }));
    assert.equal(queryClient.getQueryData(['diaries']), undefined);
    assert.equal(queryClient.getQueryData(['auth', 'me', 'token-b']), undefined);
  });

  it('keeps the token in memory when localStorage is unavailable', () => {
    g.window = {
      get localStorage(): Storage {
        throw new DOMException('denied', 'SecurityError');
      },
      addEventListener: () => {},
    };
    authToken.init();
    authToken.set('mem');
    assert.equal(authToken.get(), 'mem');
    authToken.set(null);
    assert.equal(authToken.get(), null);
  });

  it('follows login / logout from another tab (storage event)', async () => {
    authToken.init();
    let calls = 0;
    authToken.subscribe(() => {
      calls += 1;
    });
    local.setItem('auth.token', 'from-other-tab');
    storageListeners.forEach((listener) => listener({ key: 'auth.token' }));
    const { adapter, seen } = respond(200);
    await httpClient.get('/me', { adapter });
    assert.equal(seen[0], 'Bearer from-other-tab');
    assert.equal(calls, 1);
    // 관계없는 key 는 무시
    storageListeners.forEach((listener) => listener({ key: 'other' }));
    assert.equal(calls, 1);
  });
});
