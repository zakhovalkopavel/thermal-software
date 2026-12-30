import { useQuery } from '@tanstack/react-query';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';
import type { SolutionHtcRequest } from '../types/solution-htc-request.type';

export function useSolutionHtc(input: SolutionHtcRequest | null) {
  return useQuery({
    queryKey: PROCESSES_QUERY_KEYS.calculation('solution-htc', input),
    queryFn: () => htcApi.solutionHtc(input as SolutionHtcRequest),
    enabled: input !== null,
    staleTime: Infinity,
    retry: false,
  });
}

export function useSolutionSalts() {
  return useQuery({
    queryKey: ['processes', 'htc', 'solution-salts'],
    queryFn: htcApi.solutionSalts,
  });
}
