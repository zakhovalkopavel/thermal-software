import type { TemperatureSweep } from '../../../types/temperature-sweep.type';

export const OTHER_MATERIALS_UI = {
  defaultPressure_Pa: 101_325,
  defaultSweep: { mode: 'range', unit: 'C', value: 500, from: 0, to: 1000, step: 100 } satisfies TemperatureSweep,
  param: 'compound',
} as const;
