import { describe, expect, it } from 'vitest';
import { convertTemperatureSweepBoundary } from './convert-temperature-sweep-unit.mapper';

describe('materials › convert-temperature-sweep-unit', () => {
  it('rounds C→K and K→C boundaries to integers', () => {
    expect(convertTemperatureSweepBoundary(27, 'C', 'K')).toBe(300);
    expect(convertTemperatureSweepBoundary(300, 'K', 'C')).toBe(27);
    expect(convertTemperatureSweepBoundary(1227, 'C', 'K')).toBe(1500);
  });

  it('leaves null and same-unit values unchanged', () => {
    expect(convertTemperatureSweepBoundary(null, 'C', 'K')).toBeNull();
    expect(convertTemperatureSweepBoundary(25.5, 'C', 'C')).toBe(25.5);
  });
});
