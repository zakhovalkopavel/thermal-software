import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { TEMPERATURE_SWEEP } from '../constants/temperature-sweep.constants';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

const GRID_EPSILON = 1e-9;
const GRID_DECIMALS = 6;

function rangeValues(from: number, to: number, step: number): number[] {
  const count = Math.floor((to - from) / step + GRID_EPSILON) + 1;
  const values = Array.from({ length: count }, (_, index) => from + index * step);
  if (to - values[values.length - 1] > GRID_EPSILON) values.push(to);
  return values;
}

/** Evenly spaced temperatures including both ends (exactly `points` values when points ≥ 2). */
function evenlySpaced(from: number, to: number, points: number): number[] {
  if (points <= 1 || Math.abs(to - from) <= GRID_EPSILON) return [from];
  const step = (to - from) / (points - 1);
  return Array.from({ length: points }, (_, index) =>
    index === points - 1 ? to : from + index * step,
  );
}

/**
 * Temperatures of the sweep in K, both ends included.
 * When the requested step would exceed `maxPoints`, uses an even grid of `maxPoints` instead.
 * Throws a user-facing message when the sweep fields are invalid.
 */
export function toTemperatureGrid(sweep: TemperatureSweep, maxPoints: number = TEMPERATURE_SWEEP.maxPoints): number[] {
  const toKelvin = (value: number) =>
    Number((sweep.unit === 'C' ? celsiusToKelvin(value) : value).toFixed(GRID_DECIMALS));

  if (sweep.mode === 'single') {
    if (sweep.value === null) throw new Error('Enter a temperature.');
    return [toKelvin(sweep.value)];
  }

  const { from, to, step } = sweep;
  if (from === null || to === null || step === null) throw new Error('Enter from, to and step.');
  if (step <= 0) throw new Error('Step must be positive.');
  if (to < from) throw new Error('"To" must not be below "from".');

  const requested = rangeValues(from, to, step);
  const values = requested.length > maxPoints ? evenlySpaced(from, to, maxPoints) : requested;
  return values.map(toKelvin);
}
