/**
 * Petukhov 1970 eqs. (48)–(49). `log` is base 10, matching the printed 1.82.
 */
export const PETUKHOV = {
  K1_PREFACTOR: 3.4,
  K2_OFFSET: 11.7,
  K2_PR_PREFACTOR: 1.8,
  K2_PR_EXPONENT: -1 / 3,
  FRICTION_LOG_PREFACTOR: 1.82,
  FRICTION_LOG_OFFSET: 1.64,
} as const;
