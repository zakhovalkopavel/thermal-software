import { useQueries } from '@tanstack/react-query';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { TemperatureSweepPoint } from '../types/temperature-sweep-point.type';

/** One dimensionless request per medium temperature; `input` null = not requested. */
export function useTemperatureSweep(input: DimensionlessInput | null, temperatures: number[]) {
  const requests = input
    ? temperatures.map((T_fluid_K) => ({ T_fluid_K, input: { ...input, T_fluid_K, compareAll: false } }))
    : [];

  return useQueries({
    queries: requests.map((request) => ({
      queryKey: PROCESSES_QUERY_KEYS.calculation('dimensionless', request.input),
      queryFn: () => htcApi.dimensionless(request.input),
      staleTime: Infinity,
      retry: false,
    })),
    combine: (results) => ({
      points: results.map(
        (result, index): TemperatureSweepPoint => ({
          T_fluid_K: requests[index].T_fluid_K,
          result: result.data,
          error: result.error ?? undefined,
        }),
      ),
      loading: results.some((result) => result.isLoading),
      failed: results.filter((result) => result.error).length,
    }),
  });
}
