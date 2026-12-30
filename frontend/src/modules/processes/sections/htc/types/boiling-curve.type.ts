import type { BoilingCurveAnchor } from './boiling-curve-anchor.type';
import type { BoilingCurveState } from './boiling-curve-state.type';

export type BoilingCurve = {
  compoundId?: string;
  T_sat_K?: number;
  T_bath_K?: number;
  P_Pa?: number;
  /** Start of boiling; missing when boiling starts at saturation. */
  onset?: BoilingCurveAnchor;
  peak?: BoilingCurveAnchor;
  minimum?: BoilingCurveAnchor;
  points: BoilingCurveState[];
  warnings: string[];
  /** Why no curve was formed. */
  reason?: string;
};
