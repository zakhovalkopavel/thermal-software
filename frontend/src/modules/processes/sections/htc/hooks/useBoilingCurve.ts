import { useQuery } from '@tanstack/react-query';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';
import type { BoilingCurveRequest } from '../types/boiling-curve-request.type';

export function useBoilingCurve(request: BoilingCurveRequest | null) {
  return useQuery({
    queryKey: PROCESSES_QUERY_KEYS.calculation('boiling-curve', request),
    queryFn: () => htcApi.boilingCurve(request as BoilingCurveRequest),
    enabled: request !== null,
    staleTime: Infinity,
    retry: false,
  });
}
