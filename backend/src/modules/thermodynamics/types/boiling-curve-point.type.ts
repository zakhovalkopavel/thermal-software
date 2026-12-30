import { BoilingCurveRegime } from '../enums/boiling-curve-regime.enum';

/** One calculated wall state on the boiling curve. */
export type BoilingCurvePoint = {
  T_wall_K: number;
  q_W_m2: number;
  h_W_m2K: number;
  regime: BoilingCurveRegime;
};
