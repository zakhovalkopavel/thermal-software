import { describe, expect, it } from 'vitest';
import { massPercentToFraction } from './mass-percent-to-fraction.mapper';

describe('massPercentToFraction', () => {
  it('converts wt% to a mass fraction', () => {
    expect(massPercentToFraction(10)).toBeCloseTo(0.1);
    expect(massPercentToFraction(0)).toBe(0);
  });
});
