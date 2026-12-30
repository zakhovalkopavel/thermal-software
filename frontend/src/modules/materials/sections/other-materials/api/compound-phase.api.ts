import { api } from '@/shared/api/client';
import type { CompoundPhaseConstants } from '../types/compound-phase-constants.type';
import type { CompoundPhaseProperties } from '../types/compound-phase-properties.type';
import type { OtherMaterialRequest } from '../types/other-material-request.type';

export const compoundPhaseApi = {
  constants: async (id: string): Promise<CompoundPhaseConstants> =>
    (await api.get<CompoundPhaseConstants>(`/compounds/${encodeURIComponent(id)}/phase-constants`)).data,

  properties: async ({ compoundId, ...input }: OtherMaterialRequest): Promise<CompoundPhaseProperties> =>
    (await api.post<CompoundPhaseProperties>(`/compounds/${encodeURIComponent(compoundId)}/phase-properties`, input))
      .data,
};
