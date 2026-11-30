import { api } from '@/shared/api/client';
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
};
