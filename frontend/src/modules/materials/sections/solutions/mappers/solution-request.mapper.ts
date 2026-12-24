import { atmToPa } from '@/shared/utils/atm-to-pa';
import { massPercentToFraction } from './mass-percent-to-fraction.mapper';
import { solutionTemperatureToKelvin } from './solution-temperature-to-kelvin.mapper';
import type { SolutionCalculateRequest } from '../types/solution-calculate-request.type';
import type { SolutionSaltRow } from '../types/solution-salt-row.type';
import type { SolutionTemperatureUnit } from '../types/solution-temperature-unit.type';

export function solutionRequestFromForm(
  rows: SolutionSaltRow[],
  temperature: number | null,
  pressure_atm: number | null,
  temperatureUnit: SolutionTemperatureUnit = 'C',
): SolutionCalculateRequest {
  if (temperature == null) throw new Error('Enter a temperature.');
  if (pressure_atm == null || pressure_atm <= 0) throw new Error('Enter a positive pressure.');
  const selected = rows.filter((row) => row.formula && row.massPercent != null && row.massPercent > 0);
  if (selected.length === 0) throw new Error('Select at least one salt.');
  const formulas = selected.map((row) => row.formula as string);
  if (new Set(formulas).size !== formulas.length) throw new Error('Each salt can be selected once.');
  const totalPercent = selected.reduce((sum, row) => sum + (row.massPercent as number), 0);
  if (totalPercent >= 100) throw new Error('Salt mass percents must sum to less than 100%.');
  const temperatureK = solutionTemperatureToKelvin(temperature, temperatureUnit);
  const pressurePa = atmToPa(pressure_atm);
  if (selected.length === 1) {
    return {
      kind: 'single',
      solute: selected[0].formula as string,
      massFraction: massPercentToFraction(selected[0].massPercent as number),
      temperatureK,
      pressurePa,
    };
  }
  return {
    kind: 'mixture',
    components: selected.map((row) => ({
      solute: row.formula as string,
      massFraction: massPercentToFraction(row.massPercent as number),
    })),
    temperatureK,
    pressurePa,
  };
}
