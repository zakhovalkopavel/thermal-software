import { api } from '@/shared/api/client';
import type { CompoundGasBounds } from '../types/compound-gas-bounds.type';
import type { CompoundLiquidBounds } from '../types/compound-liquid-bounds.type';
import type { CompoundSearchHit } from '../types/compound-search-hit.type';
import type { CompoundSolidBounds } from '../types/compound-solid-bounds.type';
import type { GasCompoundConstants } from '../types/gas-compound-constants.type';
import type { SolidConductorSummary } from '../types/solid-conductor-summary.type';

export const compoundsApi = {
  listSolidConductors: async (): Promise<SolidConductorSummary[]> =>
    (await api.get<SolidConductorSummary[]>('/compounds/solid-conductors')).data,

  search: async (params: {
    q: string;
    limit?: number;
    gasesOnly?: boolean;
    liquidsOnly?: boolean;
    solidsOnly?: boolean;
  }): Promise<CompoundSearchHit[]> =>
    (
      await api.get<CompoundSearchHit[]>('/compounds/search', {
        params: {
          q: params.q,
          limit: params.limit ?? 20,
          gasesOnly: params.gasesOnly ?? false,
          liquidsOnly: params.liquidsOnly ?? false,
          solidsOnly: params.solidsOnly ?? false,
        },
      })
    ).data,

  gasBounds: async (id: string, P_Pa?: number): Promise<CompoundGasBounds> =>
    (
      await api.get<CompoundGasBounds>(`/compounds/${encodeURIComponent(id)}/gas-bounds`, {
        params: P_Pa != null ? { P_Pa } : undefined,
      })
    ).data,

  gasConstants: async (id: string): Promise<GasCompoundConstants> =>
    (await api.get<GasCompoundConstants>(`/compounds/${encodeURIComponent(id)}/gas-constants`)).data,

  liquidBounds: async (id: string, P_Pa?: number): Promise<CompoundLiquidBounds> =>
    (
      await api.get<CompoundLiquidBounds>(`/compounds/${encodeURIComponent(id)}/liquid-bounds`, {
        params: P_Pa != null ? { P_Pa } : undefined,
      })
    ).data,

  solidBounds: async (id: string): Promise<CompoundSolidBounds> =>
    (await api.get<CompoundSolidBounds>(`/compounds/${encodeURIComponent(id)}/solid-bounds`)).data,
};
