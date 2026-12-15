/**
 * 서버 컴포넌트 / Route Handler 에서 API 서버를 호출하는 헬퍼.
 * NOTE: API_URL 은 서버에서만 읽는다. (NEXT_PUBLIC_ 이 아니므로 브라우저 번들에 들어가지 않음)
 */
export const apiUrl = () => (process.env.API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

export interface Health {
  status: 'ok';
  uptime: number;
  version?: string;
  commit?: string;
}

export const isHealth = (value: unknown): value is Health =>
  typeof value === 'object' &&
  value !== null &&
  (value as Health).status === 'ok' &&
  typeof (value as Health).uptime === 'number';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * SERVER 템플릿 응답(`{ data }` / `{ error: { message } }`)을 풀어서 돌려준다.
 * 네트워크 오류도 throw 하지 않고 { ok: false } 로 돌려줘서 페이지 렌더링이 깨지지 않게 한다.
 * validate 를 주면 응답 모양이 다를 때도 { ok: false } 로 돌려준다. (외부 응답을 타입만 믿고 쓰지 않도록)
 */
export async function apiGet<T>(
  path: string,
  {
    fetcher = fetch,
    timeoutMs = 3000,
    validate,
  }: { fetcher?: typeof fetch; timeoutMs?: number; validate?: (data: unknown) => data is T } = {},
): Promise<ApiResult<T>> {
  try {
    const res = await fetcher(`${apiUrl()}${path}`, {
      // NOTE: 매 요청마다 새로 가져온다. 캐시하려면 { next: { revalidate: 초 } } 로 바꿀 것.
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await res.json().catch(() => null)) as {
      data?: T;
      error?: { message?: string };
    } | null;
    if (!res.ok || !body || !('data' in body)) {
      return { ok: false, error: body?.error?.message ?? `HTTP ${res.status}` };
    }
    if (validate && !validate(body.data)) {
      return { ok: false, error: 'unexpected response shape' };
    }
    return { ok: true, data: body.data as T };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}
