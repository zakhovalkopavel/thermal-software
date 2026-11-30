import { useQuery } from '@tanstack/react-query';
import { compoundsApi } from '../api/compounds.api';
import { MATERIALS_QUERY_KEYS } from '../constants/materials-query-keys.constants';

export function useCompoundSolidBounds(id: string | null, enabled = true) {
  return useQuery({
    queryKey: [...MATERIALS_QUERY_KEYS.compoundSolidBounds, id],
    queryFn: () => compoundsApi.solidBounds(id as string),
    enabled: enabled && Boolean(id),
    staleTime: 60_000,
  });
}
