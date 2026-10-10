import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authToken, useAuthToken } from '~libs/auth';
import type { AuthResult } from '~models';
import { authRepository, healthRepository } from '~repositories';

export const queryKeys = {
  health: ['health'] as const,
  /** NOTE: 토큰별로 캐시한다. 다른 탭에서 계정을 바꾸거나 401 로 로그아웃돼도 이전 유저가 보이지 않게. */
  me: (token: string | null) => ['auth', 'me', token] as const,
  meAll: ['auth', 'me'] as const,
};

export const useHealth = () =>
  useQuery({
    queryKey: queryKeys.health,
    queryFn: healthRepository.get,
    retry: false,
  });

/** 로그인한 유저. 토큰이 없으면 요청하지 않는다. (토큰이 만료돼 401 이면 httpClient 가 로그아웃시킨다) */
export const useMe = () => {
  const token = useAuthToken();
  return useQuery({
    queryKey: queryKeys.me(token),
    queryFn: authRepository.me,
    enabled: !!token,
    retry: false,
  });
};

const useOnAuthenticated = () => {
  const queryClient = useQueryClient();
  return ({ user, token }: AuthResult) => {
    // NOTE: 캐시를 먼저 채워야 토큰이 바뀌며 리렌더될 때 /auth/me 를 다시 부르지 않는다.
    queryClient.setQueryData(queryKeys.me(token), user);
    authToken.set(token);
  };
};

export const useLogin = () =>
  useMutation({ mutationFn: authRepository.login, onSuccess: useOnAuthenticated() });

export const useSignup = () =>
  useMutation({ mutationFn: authRepository.signup, onSuccess: useOnAuthenticated() });

export const useLogout = () => {
  const queryClient = useQueryClient();
  return () => {
    authToken.set(null);
    // NOTE: 다른 유저 정보가 캐시에 남지 않도록 지운다.
    queryClient.removeQueries({ queryKey: queryKeys.meAll });
  };
};
