/** Result of rewriting slag fluorides onto a CaF₂ + free-oxide basis. */
export type NakamotoFluorideRemapResult = {
  /** Normalised wt% after exchange (Σ = 100 when any mass remains) */
  composition_wt_pct: Record<string, number>;
  /** True when any NaF/KF/…/F was converted */
  exchanged: boolean;
  /** Scale factor applied when CaO was insufficient (1 = full exchange) */
  exchangeFraction: number;
  /** Input fluoride keys that could not be fully converted */
  residualFluorides: string[];
  warnings: string[];
};
