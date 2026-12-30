import type { SolutionTemperatureUnit } from '../types/solution-temperature-unit.type';

export function solutionTemperatureUnitLabel(unit: SolutionTemperatureUnit): string {
  return unit === 'C' ? '°C' : 'K';
}
