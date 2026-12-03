import { useMutation, useQuery } from '@tanstack/react-query';
import type { TextStyle } from '~models';
import { diaryRepository, healthRepository } from '~repositories';

export const queryKeys = {
  health: ['health'] as const,
};

export const useHealth = () =>
  useQuery({
    queryKey: queryKeys.health,
    queryFn: healthRepository.get,
    retry: false,
  });

export const useDiaryToText = () =>
  useMutation({
    mutationFn: ({ diary, style }: { diary: string; style: TextStyle }) =>
      diaryRepository.toText(diary, style),
  });

export const useDiaryToImages = () =>
  useMutation({ mutationFn: (diary: string) => diaryRepository.toImages(diary) });
