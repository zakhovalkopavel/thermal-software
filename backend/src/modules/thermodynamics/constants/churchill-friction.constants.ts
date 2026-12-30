/**
 * Churchill 1977 all-regime friction, eq. (18). Darcy factor in Gnielinski is 8f.
 */
export const CHURCHILL_FRICTION = {
  LAMINAR_PREFACTOR: 8,
  LAMINAR_EXPONENT: 12,
  A_PREFACTOR: 2.457,
  A_RE_PREFACTOR: 7,
  A_RE_EXPONENT: 0.9,
  ROUGHNESS_PREFACTOR: 0.27,
  A_EXPONENT: 16,
  B_NUMERATOR: 37530,
  B_EXPONENT: 16,
  SUM_EXPONENT: -1.5,
  OUTER_EXPONENT: 1 / 12,
  DARCY_FACTOR: 8,
} as const;
