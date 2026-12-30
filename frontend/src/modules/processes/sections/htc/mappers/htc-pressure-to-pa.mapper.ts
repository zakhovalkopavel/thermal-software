import { barToPa } from '@/shared/utils/bar-to-pa';
import type { HtcPressureUnit } from '../types/htc-pressure-unit.type';

/** Convert a form pressure into pascals for the API. */
export function htcPressureToPa(value: number, unit: HtcPressureUnit): number {
  return unit === 'Pa' ? value : barToPa(value);
}
