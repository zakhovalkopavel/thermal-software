import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import type { SolutionTemperatureUnit } from '../types/solution-temperature-unit.type';

/** Convert a form temperature into the kelvin value the solutions API expects. */
export function solutionTemperatureToKelvin(
  value: number,
  unit: SolutionTemperatureUnit,
): number {
  return unit === 'K' ? value : celsiusToKelvin(value);
}
