import { describe, expect, it } from 'vitest';
import { toTemperatureGrid } from './temperature-grid.mapper';

describe('htc › temperature-grid', () => {
  it('spreads the points evenly, both ends included', () => {
    expect(toTemperatureGrid({ from_K: 350, to_K: 370, points: 5 })).toEqual([350, 355, 360, 365, 370]);
  });

  it('rejects missing values, a reversed range and too many points', () => {
    expect(() => toTemperatureGrid({ from_K: null, to_K: 370, points: 5 })).toThrow(
      'Enter the temperature range and the number of points.',
    );
    expect(() => toTemperatureGrid({ from_K: 370, to_K: 350, points: 5 })).toThrow(
      'Temperatures must satisfy from < to.',
    );
    expect(() => toTemperatureGrid({ from_K: 350, to_K: 370, points: 26 })).toThrow('Use 2–25 points.');
  });
});
