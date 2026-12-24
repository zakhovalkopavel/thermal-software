import { describe, expect, it } from 'vitest';
import { convertSolutionTemperatureUnit } from './convert-solution-temperature-unit.mapper';

describe('convertSolutionTemperatureUnit', () => {
  it('preserves the physical temperature on a unit toggle', () => {
    expect(convertSolutionTemperatureUnit(25, 'C', 'K')).toBe(298.15);
    expect(convertSolutionTemperatureUnit(298.15, 'K', 'C')).toBe(25);
  });

  it('leaves null and same-unit values unchanged', () => {
    expect(convertSolutionTemperatureUnit(null, 'C', 'K')).toBeNull();
    expect(convertSolutionTemperatureUnit(25, 'C', 'C')).toBe(25);
  });
});
