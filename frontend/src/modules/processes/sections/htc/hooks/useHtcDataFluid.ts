import { useQuery } from '@tanstack/react-query';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';

/** Measured sets of one liquid. Pass null when nothing is measured for it. */
export function useHtcDataFluid(compoundId: string | null) {
  return useQuery({
    queryKey: PROCESSES_QUERY_KEYS.calculation('htc-data-fluid', compoundId),
    queryFn: () => htcApi.htcDataFluid(compoundId as string),
    enabled: compoundId !== null,
    staleTime: Infinity,
  });
}
