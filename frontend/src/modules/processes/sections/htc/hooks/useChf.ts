import { useQuery } from '@tanstack/react-query';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';
import type { ChfInput } from '../types/chf-input.type';

export function useChf(input: ChfInput | null) {
  return useQuery({
    queryKey: PROCESSES_QUERY_KEYS.calculation('chf', input),
    queryFn: () => htcApi.chf(input as ChfInput),
    enabled: input !== null,
    staleTime: Infinity,
    retry: false,
  });
}
