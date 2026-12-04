import { api } from '@/shared/api/client';
import type { MaterialRangeAverage } from '../types/material-range-average.type';
import type { RefractoryProductQuery } from '../types/refractory-product-query.type';
import type { RefractoryProductResult } from '../types/refractory-product-result.type';
import type { RefractoryProductSummary } from '../types/refractory-product-summary.type';

export const refractoryProductsApi = {
  list: async (): Promise<RefractoryProductSummary[]> =>
    (await api.get<RefractoryProductSummary[]>('/refractory/refractories')).data,
  getProperties: async (query: RefractoryProductQuery): Promise<RefractoryProductResult> =>
    (await api.get<RefractoryProductResult>('/refractory/refractories/properties', { params: query })).data,
  rangeAverage: async (query: {
    material: string;
    T0_K: number;
    T1_K: number;
  }): Promise<MaterialRangeAverage> =>
    (
      await api.get<MaterialRangeAverage>('/refractory/refractories/properties/range-average', {
        params: query,
      })
    ).data,
};
