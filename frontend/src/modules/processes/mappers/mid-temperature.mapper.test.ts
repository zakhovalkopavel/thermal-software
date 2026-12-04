import { describe, expect, it } from 'vitest';
import { toMidTemperature_C } from './mid-temperature.mapper';

describe('processes › mid-temperature', () => {
  it('returns the integer midpoint of the interval', () => {
    expect(toMidTemperature_C(20, 850)).toBe(435);
    expect(toMidTemperature_C(850, 20)).toBe(435);
    expect(toMidTemperature_C(0, 100)).toBe(50);
    expect(toMidTemperature_C(10, 11)).toBe(11);
  });

  it('returns null when either end is missing', () => {
    expect(toMidTemperature_C(null, 850)).toBeNull();
    expect(toMidTemperature_C(20, undefined)).toBeNull();
  });
});
