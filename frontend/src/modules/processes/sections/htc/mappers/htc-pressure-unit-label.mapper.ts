import type { HtcPressureUnit } from '../types/htc-pressure-unit.type';

export function htcPressureUnitLabel(unit: HtcPressureUnit): string {
  return unit === 'bar' ? 'bar' : 'Pa';
}
