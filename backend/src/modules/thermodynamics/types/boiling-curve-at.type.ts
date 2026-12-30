import { BoilingCurvePoint } from './boiling-curve-point.type';

/** Curve state at one wall, with the methods of the two points. */
export type BoilingCurveAt = {
  peakTemperature_K: number;
  peakFlux_W_m2: number;
  peakMethod: string;
  peakFluxMethod: string;
  minimumTemperature_K: number;
  minimumFlux_W_m2: number;
  minimumMethod: string;
  minimumFluxMethod: string;
  point?: BoilingCurvePoint;
};
