import { BoilingCurveShapeConstants } from '../types/boiling-curve-shape.type';

/** Log-log cubic between the two points and the nucleate branch below point 1. */
export class BoilingCurveShape {
  /** Heat flux at a superheat up to point 2. The slope is zero at both points. */
  static flux(input: {
    deltaT_K: number;
    peakFlux_W_m2: number;
    peakSuperheat_K: number;
    minimumFlux_W_m2: number;
    minimumSuperheat_K: number;
    shape: BoilingCurveShapeConstants;
  }): number {
    const x = Math.log(input.deltaT_K / input.peakSuperheat_K);
    if (x < 0) return input.peakFlux_W_m2 * BoilingCurveShape.nucleateRatio(x, input.shape);
    const span = Math.log(input.minimumSuperheat_K / input.peakSuperheat_K);
    const u = (x / span) ** input.shape.p;
    return input.peakFlux_W_m2
      * (input.minimumFlux_W_m2 / input.peakFlux_W_m2) ** (3 * u ** 2 - 2 * u ** 3);
  }

  private static nucleateRatio(x: number, shape: BoilingCurveShapeConstants): number {
    const corner = Math.log(shape.r);
    return x < 2 * corner
      ? Math.exp(shape.n * (x - corner))
      : Math.exp((shape.n * x ** 2) / (4 * corner));
  }
}
