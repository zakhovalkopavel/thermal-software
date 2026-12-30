import { describe, expect, it } from 'vitest';
import type { HtcDataSet } from '../types/htc-data-set.type';
import { htcTestConditions } from './htc-test-conditions.mapper';

const set = (extra: Partial<HtcDataSet>): HtcDataSet => ({
  id: 'x',
  kind: 'boiling-curve',
  ref: 'BuiDhir1985',
  pages: '1',
  conditions: { pressurePa: 101325, bulkSubcoolingK: 0, wall: 'copper', wallCompoundId: 'copper' },
  points: [{ wallSuperheatK: 20, heatFlux_W_m2: 8e5, alpha_W_m2K: 4e4 }],
  ...extra,
});

describe('htcTestConditions', () => {
  it('lists each pressure, bath and wall once, most points first', () => {
    const base = set({}).conditions;
    const tests = htcTestConditions([
      set({}),
      set({ conditions: { ...base, pressurePa: 7e5 }, points: Array(5).fill({}) }),
      set({ id: 'y' }),
      set({ kind: 'minimum-film', conditions: { ...base, pressurePa: 9e5 } }),
      set({ kind: 'critical-flux', conditions: { ...base, pressurePa: 8e5 } }),
      set({ conditions: { wall: 'copper' } }),
    ]);
    expect(tests.map((test) => [test.P_Pa, test.points])).toEqual([[7e5, 5], [101325, 2]]);
    expect(tests[0].label).toBe('7 bar, boiling bath, copper');
  });

  it('puts tests with a known wall before a larger test without one', () => {
    const tests = htcTestConditions([
      set({ conditions: { pressurePa: 101325, bulkSubcoolingK: 0 }, points: Array(5).fill({}) }),
      set({}),
    ]);
    expect(tests.map((test) => test.wallCompoundId)).toEqual(['copper', undefined]);
  });
});
