import { describe, expect, it } from 'vitest';
import { htcHasBoilingData } from './htc-has-boiling-data.mapper';

const fluid = (sets: Record<string, number>) => ({
  compoundId: 'x', name: 'x', formula: '', displayFormula: '', cas: null, sets, points: 1,
});

describe('htcHasBoilingData', () => {
  it('leaves out a liquid with only a peak flux', () => {
    expect(htcHasBoilingData(fluid({ 'critical-flux': 1 }))).toBe(false);
    expect(htcHasBoilingData(fluid({ 'critical-flux': 1, 'boiling-curve': 3 }))).toBe(true);
    expect(htcHasBoilingData(fluid({ 'minimum-film': 1 }))).toBe(true);
  });
});
