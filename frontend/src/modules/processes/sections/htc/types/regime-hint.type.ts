export type RegimeHint = {
  regime: 'condensation' | 'convection' | 'nucleate' | 'film' | null;
  boilingTemperature_K?: number;
  leidenfrostTemperature_K?: number;
  criticalTemperature_K?: number;
  nucleateMinimumTemperature_K?: number;
  nucleateMaximumTemperature_K?: number;
  q_crit_W_m2?: number;
  q_min_W_m2?: number;
  missingBoundaries: string[];
  notes: string[];
};
