import { useSyncExternalStore } from 'react';
import { httpClient } from '~libs/http-client';
import { storage } from '~libs/storage';

const KEY = 'auth.token';
const listeners = new Set<() => void>();

// NOTE: 프라이빗 모드 / 용량 초과 등으로 localStorage 에 못 쓰면 메모리에만 들고 있는다. (새로고침하면 사라짐)
let memoryToken: string | null = null;
let useMemory = false;

const persist = (token: string | null) => {
  try {
    if (token) storage.setItem(KEY, token, 'local');
    else storage.removeItem(KEY, 'local');
    useMemory = storage.getItem(KEY, 'local') !== token;
  } catch {
    useMemory = true;
  }
  memoryToken = token;
};

const apply = (token: string | null) => httpClient.setAuthorization(token ? `Bearer ${token}` : '');
const notify = () => listeners.forEach((listener) => listener());

/**
 * 로그인 토큰 저장소. localStorage 에 저장해서 새로고침해도 유지되고, 바뀌면 구독자(React)에게 알린다.
 * NOTE: localStorage 는 XSS 에 노출된다. 더 강한 보호가 필요하면 서버에서 httpOnly 쿠키로 바꿀 것.
 */
export const authToken = {
  get(): string | null {
    return useMemory ? memoryToken : storage.getItem(KEY, 'local');
  },

  set(token: string | null) {
    persist(token);
    apply(token);
    notify();
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /**
   * 앱 시작 시 한 번 호출한다.
   * - 저장된 토큰을 httpClient 에 연결
   * - 토큰을 실은 요청이 401 이면 로그아웃
   * - 다른 탭에서 로그인/로그아웃하면 이 탭에도 반영
   */
  init() {
    apply(authToken.get());
    httpClient.onUnauthorized(() => authToken.set(null));
    window.addEventListener('storage', (event) => {
      if (event.key !== null && event.key !== KEY) return;
      apply(authToken.get());
      notify();
    });
  },
};

/** 현재 토큰 (없으면 null). 로그인/로그아웃 시 리렌더된다. */
export function useAuthToken(): string | null {
  return useSyncExternalStore(authToken.subscribe, authToken.get, () => null);
}
