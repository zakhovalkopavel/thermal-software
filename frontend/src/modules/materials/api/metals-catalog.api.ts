import { api } from '@/shared/api/client';
import type { MaterialRangeAverage } from '../types/material-range-average.type';
import type { MetalSummary } from '../types/metal-summary.type';

export const metalsCatalogApi = {
  list: async (): Promise<MetalSummary[]> => (await api.get<MetalSummary[]>('/metals/list')).data,

  rangeAverage: async (query: {
    material: string;
    T0_K: number;
    T1_K: number;
  }): Promise<MaterialRangeAverage> =>
    (await api.get<MaterialRangeAverage>('/metals/thermal-properties/range-average', { params: query })).data,
};
