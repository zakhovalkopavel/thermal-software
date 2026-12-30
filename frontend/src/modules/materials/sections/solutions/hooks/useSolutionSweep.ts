import { useQuery } from '@tanstack/react-query';
import { solutionsApi } from '../api/solutions.api';
import type { SolutionSweepAxis } from '../types/solution-sweep-axis.type';

export function useSolutionSweep(
  request: {
    solute: string;
    pressurePa: number;
    axis: SolutionSweepAxis;
    massFraction?: number;
    temperatureK?: number;
    from: number;
    to: number;
    pointCount: number;
  } | null,
) {
  return useQuery({
    queryKey: ['materials', 'solutions', 'sweep', request],
    queryFn: () => solutionsApi.sweep(request!),
    enabled: request !== null,
    retry: false,
  });
}
