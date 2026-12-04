import { httpClient } from '~libs/http-client';
import type { Health, TextStyle } from '~models';

/** API 호출만 담당한다. (react-query 와 무관한 순수 함수) */
export const healthRepository = {
  get: () => httpClient.get<Health>('/health'),
};

// NOTE: OpenAI 호출(특히 DALL·E 3장 병렬)은 10초를 넘기기 쉽다.
const AI_TIMEOUT = 90_000;

export const diaryRepository = {
  toText: (diary: string, style: TextStyle) =>
    httpClient.post<string>('/diary/chat', { diary, style }, { timeout: AI_TIMEOUT }),
  toImages: (diary: string) =>
    httpClient.post<string[]>('/diary/images', { diary }, { timeout: AI_TIMEOUT }),
};
