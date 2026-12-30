import { api } from '@/shared/api/client';
import type { SolutionCalculateRequest } from '../types/solution-calculate-request.type';
import type { SolutionPropertyResult } from '../types/solution-property-result.type';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';
import type { SolutionSaltSummary } from '../types/solution-salt-summary.type';
import type { SolutionSweepAxis } from '../types/solution-sweep-axis.type';

export const solutionsApi = {
  listSalts: async (): Promise<SolutionSaltSummary[]> =>
    (await api.get<SolutionSaltSummary[]>('/solutions/salts')).data,

  calculate: async (request: SolutionCalculateRequest): Promise<SolutionPropertyResult> => {
    if (request.kind === 'single') {
      return (
        await api.post<SolutionPropertyResult>('/solutions/properties', {
          solute: request.solute,
          massFraction: request.massFraction,
          temperatureK: request.temperatureK,
          pressurePa: request.pressurePa,
        })
      ).data;
    }
    return (
      await api.post<SolutionPropertyResult>('/solutions/properties/mixture', {
        components: request.components,
        temperatureK: request.temperatureK,
        pressurePa: request.pressurePa,
      })
    ).data;
  },

  sweep: async (body: {
    solute: string;
    pressurePa: number;
    axis: SolutionSweepAxis;
    massFraction?: number;
    temperatureK?: number;
    from: number;
    to: number;
    pointCount: number;
  }): Promise<SolutionPropertySweepResult> =>
    (await api.post<SolutionPropertySweepResult>('/solutions/properties/sweep', body)).data,
};
