import { useQuery } from '@tanstack/react-query';
import { healthRepository } from '~repositories';

export const queryKeys = {
  health: ['health'] as const,
};

export const useHealth = () =>
  useQuery({
    queryKey: queryKeys.health,
    queryFn: healthRepository.get,
    retry: false,
  });
