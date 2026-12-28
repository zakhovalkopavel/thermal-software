/**
 * Reduced-state limits for gas density: ideal gas → Peng–Robinson → Helmholtz.
 * Target |Δρ| versus Helmholtz is about 0.5 % on the process-gas grid.
 * Refs: [CoolProp], [Poling5].
 */
export const GAS_DENSITY_SWITCH = {
  /** Ideal-gas P_r maxima, high T_r first. T_r below the last band refuses ideal gas. */
  IDEAL_BANDS: [
    { minTr: 1.8, maxPr: 0.10 },
    { minTr: 1.3, maxPr: 0.03 },
    { minTr: 1.0, maxPr: 0.015 },
    { minTr: 0.80, maxPr: 0.006 },
    { minTr: 0.75, maxPr: 0.005 },
  ],
  /** Peng–Robinson P_r maxima, high T_r first. Pure water skips this branch. */
  PENG_ROBINSON_BANDS: [
    { minTr: 1.3, maxPr: 0.15 },
    { minTr: 1.0, maxPr: 0.08 },
    { minTr: 0.80, maxPr: 0.03 },
    { minTr: 0.70, maxPr: 0.01 },
  ],
  /** Absolute max P [Pa] when T_c or P_c is missing. */
  FALLBACK_MAX_P_PA: 1.5e5,
  /** Minimum T [K] when T_c or P_c is missing. */
  FALLBACK_MIN_T_K: 400,
  /** Minimum superheat [K] above T_sat(P) before ideal gas or Peng–Robinson. */
  SUPERHEAT_MIN_K: 20,
} as const;
