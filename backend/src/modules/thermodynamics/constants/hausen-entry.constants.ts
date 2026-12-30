/**
 * Hausen thermal-entry Nusselt number, Incropera 2011 eq. (8.57).
 * API key remains `mills`.
 */
export const HAUSEN_ENTRY = {
  FULLY_DEVELOPED_NU: 3.66,
  GRAETZ_NUMERATOR: 0.0668,
  GRAETZ_DENOMINATOR: 0.04,
  GRAETZ_DENOMINATOR_EXPONENT: 2 / 3,
} as const;
