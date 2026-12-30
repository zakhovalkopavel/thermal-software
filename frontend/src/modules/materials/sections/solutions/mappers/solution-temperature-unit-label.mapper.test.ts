import { describe, expect, it } from 'vitest';
import { solutionTemperatureUnitLabel } from './solution-temperature-unit-label.mapper';

describe('solutionTemperatureUnitLabel', () => {
  it('labels Celsius and Kelvin', () => {
    expect(solutionTemperatureUnitLabel('C')).toBe('°C');
    expect(solutionTemperatureUnitLabel('K')).toBe('K');
  });
});
