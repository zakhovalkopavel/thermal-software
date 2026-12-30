import { HtcHintRegime } from '../enums/htc-hint-regime.enum';
import { BoilingCurvePoint } from './boiling-curve-point.type';

/** Advisory regime hint attached to an HTC result. */
export type RegimeHint = {
  regime: HtcHintRegime | null;
  boilingTemperature_K?: number;
  leidenfrostTemperature_K?: number;
  /** Wall temperature at the peak heat flux: boiling curve, or the Rohsenow crossing without a curve. */
  criticalTemperature_K?: number;
  /** Kobasko \(T_{II}\): nucleate flux equals convective flux. */
  nucleateMinimumTemperature_K?: number;
  /** Kobasko \(T_I\): start of self-regulated nucleate boiling. */
  nucleateMaximumTemperature_K?: number;
  /** Boiling-curve state at the requested wall temperature. */
  boilingCurve?: BoilingCurvePoint;
  q_crit_W_m2?: number;
  q_min_W_m2?: number;
  /** Method of `q_crit_W_m2`. */
  q_crit_method?: string;
  /** Method of `criticalTemperature_K`. */
  criticalMethod?: string;
  /** Method of `leidenfrostTemperature_K` and, when a curve is formed, of `q_min_W_m2`. */
  leidenfrostMethod?: string;
  /** Method of `q_min_W_m2`. */
  q_min_method?: string;
  missingBoundaries: string[];
  notes: string[];
};
