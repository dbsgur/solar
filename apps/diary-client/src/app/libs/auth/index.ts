import { useSyncExternalStore } from 'react';
import { httpClient } from '~libs/http-client';
import { storage } from '~libs/storage';

const KEY = 'auth.token';
const listeners = new Set<() => void>();

// NOTE: 현재 토큰은 메모리의 이 값 하나만 본다. (화면과 요청 헤더가 항상 같은 토큰을 쓰도록)
//       localStorage 는 새로고침 / 다른 탭과 공유하기 위한 저장소일 뿐이다.
//       저장이 안 되는 환경(프라이빗 모드 / 용량 초과)에서도 메모리 값으로 동작한다. (새로고침하면 사라짐)
let current: string | null = null;

const read = (): string | null => {
  try {
    return storage.getItem(KEY, 'local');
  } catch {
    return null;
  }
};

const persist = (token: string | null) => {
  try {
    if (token) storage.setItem(KEY, token, 'local');
    else storage.removeItem(KEY, 'local');
  } catch {
    // 메모리 값으로만 동작
  }
};

const apply = (token: string | null) => httpClient.setAuthorization(token ? `Bearer ${token}` : '');

const update = (token: string | null) => {
  if (token === current) return;
  current = token;
  apply(token);
  listeners.forEach((listener) => listener());
};

/**
 * 로그인 토큰 저장소. localStorage 에 저장해서 새로고침해도 유지되고, 바뀌면 구독자(React)에게 알린다.
 * NOTE: localStorage 는 XSS 에 노출된다. 더 강한 보호가 필요하면 서버에서 httpOnly 쿠키로 바꿀 것.
 */
export const authToken = {
  get(): string | null {
    return current;
  },

  set(token: string | null) {
    persist(token);
    update(token);
  },

  /** 토큰이 바뀔 때(로그인 / 로그아웃 / 401 / 다른 탭) 호출된다. */
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /**
   * 앱 시작 시 한 번 호출한다.
   * - 저장된 토큰을 불러와 httpClient 에 연결
   * - 토큰을 실은 요청이 401 이면 로그아웃
   * - 다른 탭에서 로그인/로그아웃하면 이 탭에도 반영
   */
  init() {
    current = read();
    apply(current);
    httpClient.onUnauthorized(() => authToken.set(null));
    window.addEventListener('storage', (event) => {
      if (event.key !== null && event.key !== KEY) return;
      update(read());
    });
  },
};

/** 현재 토큰 (없으면 null). 로그인/로그아웃 시 리렌더된다. */
export function useAuthToken(): string | null {
  return useSyncExternalStore(authToken.subscribe, authToken.get, () => null);
}
