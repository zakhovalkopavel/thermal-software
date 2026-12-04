import { useQueries } from '@tanstack/react-query';
import { compoundsApi } from '../../../api/compounds.api';
import { MATERIALS_QUERY_KEYS } from '../../../constants/materials-query-keys.constants';
import type { GasCompoundConstants } from '../../../types/gas-compound-constants.type';

export function useGasCompoundConstants(ids: string[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: [...MATERIALS_QUERY_KEYS.compoundGasConstants, id],
      queryFn: () => compoundsApi.gasConstants(id),
      enabled: Boolean(id),
      staleTime: 60_000,
      retry: false,
    })),
    combine: (results) => {
      const byGasId: Record<string, GasCompoundConstants | undefined> = {};
      ids.forEach((id, index) => {
        byGasId[id] = results[index]?.data;
      });
      return {
        byGasId,
        isLoading: results.some((result) => result.isLoading),
        isError: results.some((result) => result.isError),
      };
    },
  });
}
