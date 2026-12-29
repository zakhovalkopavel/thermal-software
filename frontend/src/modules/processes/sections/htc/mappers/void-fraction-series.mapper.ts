import type { VelocitySweepPoint } from '../types/velocity-sweep-point.type';

/** h against the bed void fraction reached at each velocity of the sweep. */
export function toVoidFractionSeries(points: VelocitySweepPoint[]): [number, number][] {
  return points.flatMap(({ result }) =>
    result?.fluidizedBed ? [[result.fluidizedBed.voidage, result.h_W_m2K] as [number, number]] : [],
  );
}
