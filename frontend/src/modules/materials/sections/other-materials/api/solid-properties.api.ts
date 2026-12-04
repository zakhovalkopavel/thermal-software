import { api } from '@/shared/api/client';
import type { MaterialRangeAverage } from '../../../types/material-range-average.type';
import type { SolidCpResult } from '../types/solid-cp-result.type';
import type { SolidPropertyInput } from '../types/solid-property-input.type';
import type { SolidThermalConductivityResult } from '../types/solid-thermal-conductivity-result.type';

export const solidPropertiesApi = {
  cp: async (input: SolidPropertyInput): Promise<SolidCpResult> =>
    (await api.post<SolidCpResult>('/thermodynamics/solid/cp', input)).data,

  thermalConductivity: async (
    input: SolidPropertyInput,
  ): Promise<SolidThermalConductivityResult> =>
    (await api.post<SolidThermalConductivityResult>(
      '/thermodynamics/solid/thermal-conductivity',
      input,
    )).data,

  rangeAverage: async (input: {
    compoundId: string;
    T0_K: number;
    T1_K: number;
  }): Promise<MaterialRangeAverage> =>
    (await api.post<MaterialRangeAverage>('/thermodynamics/solid/range-average', input)).data,
};
