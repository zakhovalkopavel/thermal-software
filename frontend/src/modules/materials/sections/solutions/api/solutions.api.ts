import { api } from '@/shared/api/client';
import type { SolutionCalculateRequest } from '../types/solution-calculate-request.type';
import type { SolutionPropertyResult } from '../types/solution-property-result.type';
import type { SolutionSaltSummary } from '../types/solution-salt-summary.type';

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
};
