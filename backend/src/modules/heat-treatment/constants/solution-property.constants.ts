/**
 * Numerical brackets for the aqueous-solution property algorithm.
 * Printed Conde constants stay on the correlation records.
 */
export const SOLUTION_PROPERTY = {
  /** Catalogue id whose liquid vapour-pressure equation supplies Psat and Tc. */
  WATER_COMPOUND_ID: 'water',
  /** Brent tolerance on temperature [K] and mass fraction [-]. */
  ROOT_TOL: 1e-8,
  /**
   * Open upper end of a mass fraction. ξ = 1 is pure salt and makes the
   * Conde solvent ratios singular.
   */
  MASS_FRACTION_OPEN_MAX: 1 - 1e-9,
  /** Samples used to locate a sign change before brentq. */
  SIGN_SAMPLES: 48,
} as const;
