import { paToBar } from '@/shared/utils/pa-to-bar';
import type { HtcPressureUnit } from '../types/htc-pressure-unit.type';

/** Convert a stored pascal pressure into the unit selected on the HTC form. */
export function paToHtcPressure(pa: number, unit: HtcPressureUnit): number {
  return unit === 'Pa' ? pa : paToBar(pa);
}
