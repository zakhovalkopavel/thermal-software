import { BAR_PA } from '@/shared/constants/pressure.constants';
import type { PressureUnit } from '@/shared/settings/types/pressure-unit.type';
import { atmToPa } from '@/shared/utils/atm-to-pa';
import type { UnitScale } from '../types/unit-scale.type';

export const PRESSURE_UNITS: Record<PressureUnit, UnitScale> = {
  bar: { symbol: 'bar', factor: BAR_PA, offset: 0 },
  Pa: { symbol: 'Pa', factor: 1, offset: 0 },
  atm: { symbol: 'atm', factor: atmToPa(1), offset: 0 },
};
