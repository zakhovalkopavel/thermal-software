import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { CompoundGasBounds } from '../types/compound-gas-bounds.type';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

function toSweepUnit(T_K: number, unit: TemperatureSweep['unit']): number {
  if (unit === 'C') return Math.round(kelvinToCelsius(T_K));
  return T_K;
}

/**
 * Raise temperature inputs so the gas sweep stays at / above Tb(P).
 * Does not trim the upper end — defaults and user-chosen ceilings stay put;
 * correlation ceilings are shown via the bounds hint instead.
 */
export function applyGasTemperatureBounds(
  sweep: TemperatureSweep,
  bounds: Pick<CompoundGasBounds, 'Tmin_K' | 'Tmax_K'>,
): TemperatureSweep {
  const Tmin = bounds.Tmin_K != null ? toSweepUnit(bounds.Tmin_K, sweep.unit) : null;
  if (Tmin == null) return sweep;

  if (sweep.mode === 'single') {
    let value = sweep.value;
    if (value != null && value < Tmin) value = Tmin;
    return { ...sweep, value };
  }

  let from = sweep.from;
  let to = sweep.to;
  if (from != null && from < Tmin) from = Tmin;
  if (to != null && to < Tmin) to = Tmin;
  if (from != null && to != null && from > to) to = from;
  return { ...sweep, from, to };
}
