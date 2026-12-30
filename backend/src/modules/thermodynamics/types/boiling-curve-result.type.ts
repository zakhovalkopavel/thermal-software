import { BoilingCurveAnchor } from './boiling-curve-anchor.type';
import { BoilingCurvePoint } from './boiling-curve-point.type';

/** Boiling curve, or the reason why it could not be formed. */
export type BoilingCurveResult = {
  compoundId?: string;
  T_sat_K?: number;
  T_bath_K?: number;
  P_Pa?: number;
  /** Start of nucleate boiling. No value when boiling starts at saturation. */
  onset?: BoilingCurveAnchor;
  peak?: BoilingCurveAnchor;
  minimum?: BoilingCurveAnchor;
  points: BoilingCurvePoint[];
  warnings: string[];
  reason?: string;
};
