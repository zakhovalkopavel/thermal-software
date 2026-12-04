import { describe, expect, it } from 'vitest';
import { toTauSweepGrid } from './tau-sweep-grid.mapper';

describe('thermal-distribution › tau-sweep-grid', () => {
  it('spreads τ from 0 to τ_max inclusive', () => {
    expect(toTauSweepGrid(600, 4)).toEqual([0, 200, 400, 600]);
  });

  it('rejects a missing end time and an invalid point count', () => {
    expect(() => toTauSweepGrid(null, 4)).toThrow('Enter a positive end time.');
    expect(() => toTauSweepGrid(0, 4)).toThrow('Enter a positive end time.');
    expect(() => toTauSweepGrid(600, null)).toThrow('Enter the number of points.');
    expect(() => toTauSweepGrid(600, 1)).toThrow('Use 2–30 points.');
  });
});
