/** Search settings for the flow velocity of the highest wall h. */
export const FLUIDIZED_BED_OPTIMUM = {
  /** Geometric intervals between U_mf and U_t in the first scan. */
  scanIntervals: 40,
  /** Tolerance of the refined position, as a share of the logarithmic range. */
  tolerance: 1e-6,
  /** h this close to its maximum counts as the maximum when the curve stays flat up to U_t. */
  plateauShare: 0.99,
} as const;
