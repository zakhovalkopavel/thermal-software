import { describe, expect, it } from 'vitest';
import { solutionTemperatureToKelvin } from './solution-temperature-to-kelvin.mapper';

describe('solutionTemperatureToKelvin', () => {
  it('converts Celsius and leaves Kelvin unchanged', () => {
    expect(solutionTemperatureToKelvin(25, 'C')).toBe(298.15);
    expect(solutionTemperatureToKelvin(298.15, 'K')).toBe(298.15);
  });
});
