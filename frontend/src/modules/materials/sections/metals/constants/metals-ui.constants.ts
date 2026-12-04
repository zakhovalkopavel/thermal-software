import type { TemperatureSweep } from '../../../types/temperature-sweep.type';

export const METALS_UI = {
  maxCompared: 2,
  defaultSweep: { mode: 'range', unit: 'C', value: 500, from: 0, to: 1000, step: 50 } satisfies TemperatureSweep,
} as const;
