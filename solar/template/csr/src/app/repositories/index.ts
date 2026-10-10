import { httpClient } from '~libs/http-client';
import type { AuthResult, Credentials, Health, User } from '~models';

/** API 호출만 담당한다. (react-query 와 무관한 순수 함수) */
export const healthRepository = {
  get: () => httpClient.get<Health>('/health'),
};

export const authRepository = {
  signup: (body: Credentials) => httpClient.post<AuthResult, Credentials>('/auth/signup', body),
  login: (body: Credentials) => httpClient.post<AuthResult, Credentials>('/auth/login', body),
  me: () => httpClient.get<User>('/auth/me'),
};
