import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { CompoundGasBounds } from '../types/compound-gas-bounds.type';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

/**
 * Convert a Kelvin bound into the sweep unit so the round-trip stays inside [Tmin_K, Tmax_K].
 * °C uses ceil for the floor and floor for the ceiling (integer °C fields).
 */
function toSweepUnit(
  T_K: number,
  unit: TemperatureSweep['unit'],
  edge: 'min' | 'max',
): number {
  if (unit !== 'C') return T_K;
  const C = kelvinToCelsius(T_K);
  return edge === 'min' ? Math.ceil(C) : Math.floor(C);
}

function ensureOrderedInterval(
  Tmin: number | null,
  Tmax: number | null,
  unit: TemperatureSweep['unit'],
  bounds: Pick<CompoundGasBounds, 'Tmin_K' | 'Tmax_K'>,
): { Tmin: number | null; Tmax: number | null } {
  if (Tmin == null || Tmax == null || Tmin <= Tmax) return { Tmin, Tmax };
  // Sub-degree window in °C — pick one integer that still round-trips inside Kelvin bounds.
  if (unit === 'C' && bounds.Tmin_K != null && bounds.Tmax_K != null) {
    const candidate = Math.floor(kelvinToCelsius(bounds.Tmax_K));
    const T_K = celsiusToKelvin(candidate);
    if (T_K + 1e-9 >= bounds.Tmin_K && T_K - 1e-9 <= bounds.Tmax_K) {
      return { Tmin: candidate, Tmax: candidate };
    }
  }
  return { Tmin: Tmax, Tmax };
}

export type ApplyTemperatureBoundsOptions = {
  /** When true, also clamp single-T / range end down to Tmax. */
  clampMax?: boolean;
  /**
   * When true, set the sweep to the full [Tmin, Tmax] interval (phase switch).
   * Avoids collapsing to a point when the previous range lies entirely outside the new window.
   */
  resetInterval?: boolean;
};

/**
 * Apply phase temperature bounds to a sweep.
 * Default: raise the floor only. `clampMax` also trims the ceiling.
 * `resetInterval` replaces the sweep with the valid phase window.
 * Auto-set °C bounds always round-trip inside the Kelvin window (no "must be at or below" after reset).
 */
export function applyGasTemperatureBounds(
  sweep: TemperatureSweep,
  bounds: Pick<CompoundGasBounds, 'Tmin_K' | 'Tmax_K'>,
  options: ApplyTemperatureBoundsOptions = {},
): TemperatureSweep {
  let Tmin = bounds.Tmin_K != null ? toSweepUnit(bounds.Tmin_K, sweep.unit, 'min') : null;
  let Tmax = bounds.Tmax_K != null ? toSweepUnit(bounds.Tmax_K, sweep.unit, 'max') : null;
  ({ Tmin, Tmax } = ensureOrderedInterval(Tmin, Tmax, sweep.unit, bounds));
  if (Tmin == null && Tmax == null) return sweep;

  if (options.resetInterval) {
    if (sweep.mode === 'single') {
      const value =
        Tmin != null && Tmax != null
          ? (Tmin + Tmax) / 2
          : (Tmin ?? Tmax ?? sweep.value);
      return { ...sweep, value };
    }
    const from = Tmin ?? sweep.from;
    const to = Tmax ?? Tmin ?? sweep.to;
    return { ...sweep, from, to };
  }

  const useMax = Boolean(options.clampMax);
  const maxBound = useMax ? Tmax : null;

  if (sweep.mode === 'single') {
    let value = sweep.value;
    if (value != null && Tmin != null && value < Tmin) value = Tmin;
    if (value != null && maxBound != null && value > maxBound) value = maxBound;
    return { ...sweep, value };
  }

  let from = sweep.from;
  let to = sweep.to;
  if (from != null && Tmin != null && from < Tmin) from = Tmin;
  if (to != null && Tmin != null && to < Tmin) to = Tmin;
  if (to != null && maxBound != null && to > maxBound) to = maxBound;
  if (from != null && maxBound != null && from > maxBound) from = maxBound;
  if (from != null && to != null && from > to) to = from;
  return { ...sweep, from, to };
}
