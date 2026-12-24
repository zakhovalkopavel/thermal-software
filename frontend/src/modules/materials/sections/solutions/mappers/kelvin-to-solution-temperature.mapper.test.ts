import { describe, expect, it } from 'vitest';
import { kelvinToSolutionTemperature } from './kelvin-to-solution-temperature.mapper';

describe('kelvinToSolutionTemperature', () => {
  it('shows Celsius when that unit is selected', () => {
    expect(kelvinToSolutionTemperature(298.15, 'C')).toBe(25);
    expect(kelvinToSolutionTemperature(298.15, 'K')).toBe(298.15);
  });
});
