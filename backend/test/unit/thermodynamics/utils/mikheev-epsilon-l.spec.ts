import { mikheevEpsilonL } from '../../../../src/modules/thermodynamics/utils/mikheev-epsilon-l.util';
import { pipeDuctNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/pipe-duct.nu';
import { MIKHEEV_EPSILON_L } from '../../../../src/modules/thermodynamics/constants/mikheev-epsilon-l.constants';

const RE_ROWS = [1e4, 2e4, 5e4, 1e5, 1e6] as const;
const LD_COLS = [1, 2, 5, 10, 15, 20, 30, 40, 50] as const;
const TABLE_3_1: readonly (readonly number[])[] = [
  [1.65, 1.50, 1.34, 1.23, 1.17, 1.13, 1.07, 1.03, 1],
  [1.51, 1.40, 1.27, 1.18, 1.13, 1.10, 1.05, 1.02, 1],
  [1.34, 1.27, 1.18, 1.13, 1.10, 1.08, 1.04, 1.02, 1],
  [1.28, 1.22, 1.15, 1.10, 1.08, 1.06, 1.03, 1.02, 1],
  [1.14, 1.11, 1.08, 1.05, 1.04, 1.03, 1.02, 1.01, 1],
];
const MAX_TABLE_ABS_ERROR = 0.025;

describe('mikheevEpsilonL', () => {
  it('returns 1 for fully developed l/d ≥ 50', () => {
    expect(mikheevEpsilonL(1e4, 50)).toBe(MIKHEEV_EPSILON_L.FULLY_DEVELOPED_VALUE);
    expect(mikheevEpsilonL(1e6, 60)).toBe(MIKHEEV_EPSILON_L.FULLY_DEVELOPED_VALUE);
  });

  it('matches the closed fit at Re = 1e4, l/d = 1', () => {
    const fade = 1 - 1 / MIKHEEV_EPSILON_L.FULLY_DEVELOPED_LENGTH_DIAMETER;
    const expected =
      1 +
      MIKHEEV_EPSILON_L.PREFACTOR *
        Math.pow(1e4, MIKHEEV_EPSILON_L.REYNOLDS_EXPONENT) *
        Math.pow(1, MIKHEEV_EPSILON_L.LENGTH_DIAMETER_EXPONENT) *
        Math.pow(fade, MIKHEEV_EPSILON_L.FADE_EXPONENT);
    expect(mikheevEpsilonL(1e4, 1)).toBeCloseTo(expected, 12);
    expect(mikheevEpsilonL(1e4, 1)).toBeCloseTo(1.644, 3);
  });

  it('stays within 0.025 of every Mikheev Table 3-1 cell', () => {
    let maxAbs = 0;
    for (let i = 0; i < RE_ROWS.length; i += 1) {
      for (let j = 0; j < LD_COLS.length; j += 1) {
        const fitted = mikheevEpsilonL(RE_ROWS[i], LD_COLS[j]);
        maxAbs = Math.max(maxAbs, Math.abs(fitted - TABLE_3_1[i][j]));
      }
    }
    expect(maxAbs).toBeLessThanOrEqual(MAX_TABLE_ABS_ERROR);
  });

  it('decreases with Re and with l/d inside the fit window', () => {
    expect(mikheevEpsilonL(2e4, 10)).toBeLessThan(mikheevEpsilonL(1e4, 10));
    expect(mikheevEpsilonL(1e4, 20)).toBeLessThan(mikheevEpsilonL(1e4, 10));
  });

  it('clamps l/d below 1 to the table start l/d = 1', () => {
    expect(mikheevEpsilonL(1e4, 0.5)).toBeCloseTo(mikheevEpsilonL(1e4, 1), 12);
  });

  it('returns 1 for non-positive Re or l/d', () => {
    expect(mikheevEpsilonL(0, 10)).toBe(1);
    expect(mikheevEpsilonL(1e4, 0)).toBe(1);
    expect(mikheevEpsilonL(-1, 10)).toBe(1);
  });

  it('pipeDuctNu.calculateEpsilon delegates to the same fit', () => {
    expect(pipeDuctNu.calculateEpsilon(1e4, 10)).toBeCloseTo(
      mikheevEpsilonL(1e4, 10),
      12,
    );
  });
});
