import { STANDARD_CONDITIONS } from '../../../constants/standard-conditions.constants';

/** Solver settings for inverting vapour-pressure equations to Tb(P). */
export const BOILING_TEMPERATURE = {
  /** Nominal T used when picking a covering vapour-pressure equation (standard room T). */
  preferT_K: STANDARD_CONDITIONS.TEMPERATURE_K,
  binarySearchIterations: 60,
  /**
   * Relative tolerance when treating P as inside Psat[min, max].
   * ~0.5 % covers salts whose published max sits just below 1 atm (e.g. NaCl).
   */
  pressureSpanTolerance: 0.005,
  /** Absolute T floor / ceiling when extrapolating Tb(P) beyond the published VP range. */
  extrapolationTmin_K: 50,
  extrapolationTmax_K: 6000,
} as const;
