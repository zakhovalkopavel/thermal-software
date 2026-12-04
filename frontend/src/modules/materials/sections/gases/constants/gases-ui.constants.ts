import type { TemperatureSweep } from '../../../types/temperature-sweep.type';

export const GASES_UI = {
  maxCompared: 3,
  defaultSweep: { mode: 'range', unit: 'C', value: 500, from: 0, to: 1000, step: 50 } satisfies TemperatureSweep,
  defaultPressure_atm: 1,
  cpComparisonDefault_K: 1000,
  excludedPickerIds: ['gas_mix'],
} as const;
