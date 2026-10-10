import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authToken, useAuthToken } from '~libs/auth';
import type { AuthResult } from '~models';
import { authRepository, healthRepository } from '~repositories';

export const queryKeys = {
  health: ['health'] as const,
  me: ['auth', 'me'] as const,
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
    queryKey: queryKeys.me,
    queryFn: authRepository.me,
    enabled: !!token,
    retry: false,
  });
};

const useOnAuthenticated = () => {
  const queryClient = useQueryClient();
  return ({ user, token }: AuthResult) => {
    authToken.set(token);
    queryClient.setQueryData(queryKeys.me, user);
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
    queryClient.removeQueries({ queryKey: queryKeys.me });
  };
};
