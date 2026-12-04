import { useQuery } from '@tanstack/react-query';
import { compoundsApi } from '../api/compounds.api';
import { CATALOG_CACHE } from '../constants/catalog-cache.constants';
import { MATERIALS_QUERY_KEYS } from '../constants/materials-query-keys.constants';

export function useSolidConductors(enabled = true) {
  return useQuery({
    queryKey: MATERIALS_QUERY_KEYS.solidConductors,
    queryFn: compoundsApi.listSolidConductors,
    enabled,
    ...CATALOG_CACHE,
  });
}
