import { atmToPa } from '@/shared/utils/atm-to-pa';
import type { TemperatureSweep } from '../../../types/temperature-sweep.type';

export const OTHER_MATERIALS_UI = {
  defaultPressure_Pa: atmToPa(1),
  minPressure_Pa: atmToPa(0.1),
  maxPressure_Pa: atmToPa(300),
  defaultSweep: { mode: 'range', unit: 'C', value: 500, from: 0, to: 1000, step: 100 } satisfies TemperatureSweep,
  param: 'compound',
} as const;
