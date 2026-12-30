import { useQuery } from '@tanstack/react-query';
import { metalsCatalogApi } from '../api/metals-catalog.api';
import { CATALOG_CACHE } from '../constants/catalog-cache.constants';
import { MATERIALS_QUERY_KEYS } from '../constants/materials-query-keys.constants';

export function useCopperAlloyList(enabled = true) {
  return useQuery({
    queryKey: MATERIALS_QUERY_KEYS.copperAlloys,
    queryFn: metalsCatalogApi.listCopperAlloys,
    enabled,
    ...CATALOG_CACHE,
  });
}
