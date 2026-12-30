/**
 * Coefficients of the closed fit of Mikheev 1977 Table 3-1 for ε_l(Re, l/d).
 * Fit window: Re = 1e4…1e6, l/d = 1…50. For l/d ≥ 50 the printed value is 1.
 */
export const MIKHEEV_EPSILON_L = {
  PREFACTOR: 17.2,
  REYNOLDS_EXPONENT: -0.354,
  LENGTH_DIAMETER_EXPONENT: -0.337,
  FADE_EXPONENT: 1.19,
  MIN_LENGTH_DIAMETER: 1,
  FULLY_DEVELOPED_LENGTH_DIAMETER: 50,
  FULLY_DEVELOPED_VALUE: 1,
} as const;
