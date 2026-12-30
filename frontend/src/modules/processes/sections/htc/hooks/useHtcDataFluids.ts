import { useQuery } from '@tanstack/react-query';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';

/** Liquids with measured heat-transfer data. */
export function useHtcDataFluids() {
  return useQuery({
    queryKey: PROCESSES_QUERY_KEYS.calculation('htc-data', null),
    queryFn: htcApi.htcDataFluids,
    staleTime: Infinity,
  });
}
