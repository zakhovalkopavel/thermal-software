/**
 * Printed Tolubinsky (1980) bubble rows as tabulated by Kobasko.
 * W'' = d0 · f. Refs: Tolubinsky1980, KobaskoHtFundamentals.
 */
export const TOLUBINSKY_BUBBLE_GROWTH = [
  { solute: 'H2O', massFraction: 0, d0_mm: 2.5, f_Hz: 62, wDoublePrime_m_s: 0.155 },
  { solute: 'NaCl', massFraction: 0.25, d0_mm: 2.4, f_Hz: 64.5, wDoublePrime_m_s: 0.155 },
  { solute: 'Na2CO3', massFraction: 0.29, d0_mm: 2.4, f_Hz: 65, wDoublePrime_m_s: 0.156 },
] as const;
