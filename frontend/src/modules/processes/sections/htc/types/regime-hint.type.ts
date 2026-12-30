export type RegimeHint = {
  regime: 'condensation' | 'convection' | 'nucleate' | 'transition' | 'film' | null;
  boilingTemperature_K?: number;
  leidenfrostTemperature_K?: number;
  criticalTemperature_K?: number;
  nucleateMinimumTemperature_K?: number;
  nucleateMaximumTemperature_K?: number;
  boilingCurve?: { T_wall_K: number; q_W_m2: number; h_W_m2K: number; regime: 'convection' | 'nucleate' | 'transition' | 'film' };
  q_crit_W_m2?: number;
  q_min_W_m2?: number;
  q_crit_method?: string;
  criticalMethod?: string;
  leidenfrostMethod?: string;
  q_min_method?: string;
  missingBoundaries: string[];
  notes: string[];
};
