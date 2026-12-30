import { BoilingBathProps } from './boiling-bath-props.type';
import { BoilingCurveShapeConstants } from './boiling-curve-shape.type';

/** Everything needed to evaluate the curve at any wall temperature. */
export type BoilingCurveModel = {
  compoundId: string;
  P_Pa: number;
  T_sat_K: number;
  deltaT_sub_K: number;
  peakFlux_W_m2: number;
  peakSuperheat_K: number;
  peakMethod: string;
  peakFluxMethod: string;
  minimumFlux_W_m2: number;
  minimumSuperheat_K: number;
  minimumMethod: string;
  shape: BoilingCurveShapeConstants;
  filmLength_m: number;
  /** Cylinder diameter; no value for a plate. */
  diameter_m?: number;
  h_fg_J_kg: number;
  rho_l_kg_m3: number;
  bath?: BoilingBathProps;
  warnings: string[];
};
