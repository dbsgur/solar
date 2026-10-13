import { QueryClient } from '@tanstack/react-query';
import { authToken } from '~libs/auth';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

/**
 * 토큰이 바뀌면(로그인 / 로그아웃 / 401 / 다른 탭) 이전 유저의 캐시를 모두 지운다.
 * NOTE: queryKey 에 현재 토큰이 들어 있는 쿼리만 남긴다. (로그인 직후 미리 채운 ['auth', 'me', token] 등)
 *       유저별 데이터를 캐시할 땐 지워지는 걸 전제로 하거나, 키에 토큰을 넣을 것.
 */
authToken.subscribe(() => {
  const token = authToken.get();
  const previousUser = (query: { queryKey: readonly unknown[] }) =>
    !(token && query.queryKey.includes(token));
  // NOTE: 화면에 붙어 있는(active) 쿼리를 removeQueries 로 지우면 컴포넌트가 지워진 쿼리를 계속 붙잡고
  //       이전 유저 데이터를 보여주거나 영원히 로딩에 머문다. active 는 reset(초기화 + 다시 요청)한다.
  queryClient.removeQueries({ predicate: previousUser, type: 'inactive' });
  // NOTE: 다시 요청한 결과(에러 포함)는 각 쿼리의 상태로 화면에 반영되므로 여기서는 무시한다.
  queryClient.resetQueries({ predicate: previousUser, type: 'active' }).catch(() => undefined);
});
