/**
 * Experimental decomposition temperature (Algorithm 1) — hard-cap policy for phase windows.
 */
export const DECOMPOSITION_TEMPERATURE = {
  /**
   * Td must exceed the phase floor by this margin [K] before it hard-caps Tmax.
   * Equal or lower Td (ambient parse artifacts, or Td at Tm) stays advisory only.
   */
  HARD_CAP_MARGIN_K: 1,
  /** Soft message when Td is at/below the phase floor and is not used as a hard cap. */
  SKIP_CAP_MESSAGE:
    'Experimental decomposition temperature ({T} K) is at or below the phase lower bound; '
    + 'it is shown as advisory and does not hard-cap this window.',
} as const;
