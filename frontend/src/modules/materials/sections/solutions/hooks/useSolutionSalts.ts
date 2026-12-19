import { useQuery } from '@tanstack/react-query';
import { CATALOG_CACHE } from '../../../constants/catalog-cache.constants';
import { solutionsApi } from '../api/solutions.api';

export function useSolutionSalts() {
  return useQuery({
    queryKey: ['materials', 'solutions', 'salts'],
    queryFn: solutionsApi.listSalts,
    ...CATALOG_CACHE,
  });
}
