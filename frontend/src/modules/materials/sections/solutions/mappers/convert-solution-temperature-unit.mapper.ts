import { kelvinToSolutionTemperature } from './kelvin-to-solution-temperature.mapper';
import { solutionTemperatureToKelvin } from './solution-temperature-to-kelvin.mapper';
import type { SolutionTemperatureUnit } from '../types/solution-temperature-unit.type';

/** Convert the typed temperature when the form unit changes, without rounding. */
export function convertSolutionTemperatureUnit(
  value: number | null,
  from: SolutionTemperatureUnit,
  to: SolutionTemperatureUnit,
): number | null {
  if (value === null || from === to) return value;
  const kelvin = solutionTemperatureToKelvin(value, from);
  return kelvinToSolutionTemperature(kelvin, to);
}
