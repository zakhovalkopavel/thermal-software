import { useQuery } from '@tanstack/react-query';
import { solutionsApi } from '../api/solutions.api';
import type { SolutionCalculateRequest } from '../types/solution-calculate-request.type';

export function useSolutionProperties(request: SolutionCalculateRequest | null) {
  return useQuery({
    queryKey: ['materials', 'solutions', 'properties', request],
    queryFn: () => solutionsApi.calculate(request!),
    enabled: request !== null,
    retry: false,
  });
}
