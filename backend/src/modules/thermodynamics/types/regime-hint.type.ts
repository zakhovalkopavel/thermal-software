import { HtcHintRegime } from '../enums/htc-hint-regime.enum';

/** Advisory regime hint attached to an HTC result. */
export type RegimeHint = {
  regime: HtcHintRegime | null;
  boilingTemperature_K?: number;
  leidenfrostTemperature_K?: number;
  /** Wall temperature where Auto Rohsenow flux equals CHF. */
  criticalTemperature_K?: number;
  /** Kobasko \(T_{II}\): nucleate flux equals convective flux. */
  nucleateMinimumTemperature_K?: number;
  /** Kobasko \(T_I\): start of self-regulated nucleate boiling. */
  nucleateMaximumTemperature_K?: number;
  q_crit_W_m2?: number;
  q_min_W_m2?: number;
  missingBoundaries: string[];
  notes: string[];
};
