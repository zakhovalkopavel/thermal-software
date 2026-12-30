/**
 * Tolubinsky–Kobasko nucleate-boiling coefficients and printed bubble rows.
 * Nu = NU_PREFACTOR · K^K_EXPONENT · Pr^PR_EXPONENT.
 */
export const TOLUBINSKY_KOBASKO = {
  NU_PREFACTOR: 75,
  K_EXPONENT: 0.7,
  PR_EXPONENT: -0.2,
  /** Closed-form Prandtl-ratio exponent, equal to −PR_EXPONENT. */
  PRANDTL_RATIO_EXPONENT: 0.2,
  /** Closed-form exponent 10/3 when wall superheat is given. */
  ALPHA_PREFACTOR_EXPONENT: 10 / 3,
  /** Closed-form exponent 7/3 when wall superheat is given. */
  ALPHA_SUPERHEAT_EXPONENT: 7 / 3,
  /** Mass-fraction match tolerance against a printed bubble row. */
  BUBBLE_ROW_W_TOL: 0.005,
  /** Dataset ids under shared/processed/heat-treatment. */
  OMEGA_BI_ID: 'omega_bi',
  SHAPE_FACTOR_ID: 'shape_factor',
} as const;
