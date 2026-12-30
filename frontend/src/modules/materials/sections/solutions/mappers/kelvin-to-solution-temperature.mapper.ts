import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { SolutionTemperatureUnit } from '../types/solution-temperature-unit.type';

/** Convert an API kelvin temperature into the unit selected on the form. */
export function kelvinToSolutionTemperature(
  kelvin: number,
  unit: SolutionTemperatureUnit,
): number {
  return unit === 'K' ? kelvin : kelvinToCelsius(kelvin);
}
