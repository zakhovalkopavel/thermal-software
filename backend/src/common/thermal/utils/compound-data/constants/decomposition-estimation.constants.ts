/**
 * Application policy for Algorithm 2 (Arrhenius isokinetic Td).
 * ICTAC: evaluate kinetics at stated conditions of interest — not a material coefficient.
 * Refs: ICTAC2022; Arrhenius form as in NSRDS21.
 */
export const DECOMPOSITION_ESTIMATION = {
  /** First-order rate used to define isokinetic Td [s⁻¹] (≈11.5 min half-life). */
  ISOKINETIC_RATE_S: 1e-3,
  /** Soft-advisory message template; `{T}` is replaced with Td_est [K] to fixed decimals. */
  SOFT_MESSAGE:
    'Properties above the estimated decomposition temperature ({T} K) are unreliable; this limit is estimated, not measured.',
} as const;
