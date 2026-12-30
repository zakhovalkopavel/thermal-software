/** Kobasko T_I, Auto Rohsenow CHF wall and flux bounds for a solution nucleate window. */
export type SolutionNucleateWindow = {
  nucleateMaximumTemperature_K?: number;
  criticalTemperature_K?: number;
  q_crit_W_m2?: number;
  q_min_W_m2?: number;
  chfWarning?: string;
};
