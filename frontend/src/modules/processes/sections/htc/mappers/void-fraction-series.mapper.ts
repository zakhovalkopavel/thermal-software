import type { VelocitySweepPoint } from '../types/velocity-sweep-point.type';

/** Bed void fraction against flow velocity, for each calculated point of the sweep. */
export function toVoidFractionSeries(points: VelocitySweepPoint[]): [number, number][] {
  return points.flatMap(({ w_m_s, result }) =>
    result?.fluidizedBed ? [[w_m_s, result.fluidizedBed.voidage] as [number, number]] : [],
  );
}
