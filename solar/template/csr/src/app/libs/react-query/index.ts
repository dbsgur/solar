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
  queryClient.removeQueries({ predicate: (query) => !(token && query.queryKey.includes(token)) });
});
