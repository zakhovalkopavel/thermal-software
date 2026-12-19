/**
 * Pure-water polynomials from the Laliberté 2009 figshare workbook.
 * Stored here so runtime never reads `solution/laliberte2009/`.
 */
export const LALIBERTE_2009_WATER = {
  density: {
    b5: -2.8054253e-10,
    b4: 1.0556302e-7,
    b3: -4.6170461e-5,
    b2: -0.0079870401,
    b1: 16.945176,
    b0: 999.83952,
    d1: 0.01687985,
  },
  viscosity: {
    n0: 245.9996,
    n1: 5.284245,
    n2: 0.055943,
    n3: 137.3664,
  },
  /** mPa·s → Pa·s. */
  VISCOSITY_TO_SI: 1e-3,
  /** kJ/(kg·K) → J/(kg·K). */
  HEAT_CAPACITY_TO_SI: 1e3,
  EXPONENT_SCALE: 1e-6,
  CP_EXP_SCALE: 0.01,
} as const;
