import { api } from '@/shared/api/client';
import type { MaterialRangeAverage } from '../../../types/material-range-average.type';

export const solidPropertiesApi = {
  rangeAverage: async (input: {
    compoundId: string;
    T0_K: number;
    T1_K: number;
  }): Promise<MaterialRangeAverage> =>
    (await api.post<MaterialRangeAverage>('/thermodynamics/solid/range-average', input)).data,
};
