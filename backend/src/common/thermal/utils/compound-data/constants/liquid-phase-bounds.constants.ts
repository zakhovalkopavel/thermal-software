/**
 * Liquid phase temperature-window policy for compound-data bounds.
 */
export const LIQUID_PHASE_BOUNDS = {
  /**
   * When Tb(P) is within this margin [K] of Tm (or below), treat the pressure as
   * sub-triple / sublimation: no stable liquid range (e.g. CO₂ at 1 atm).
   */
  SUBLIMATION_MARGIN_K: 1,
  /** User-facing message; `{Tb}` and `{Tm}` are replaced with kelvin values. */
  NO_LIQUID_AT_PRESSURE_MESSAGE:
    'No liquid range at this pressure: Tb(P) ({Tb} K) is at or below Tm ({Tm} K); '
    + 'the substance sublimes. Raise pressure above the triple point to obtain a liquid window.',
} as const;
