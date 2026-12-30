import type { TemperatureSweepPoint } from '../types/temperature-sweep-point.type';

const OUTSIDE_RANGE = 'outside the fluidized range';

/** Splits missing chart points into temperatures where the bed is not fluidized and other failures. */
export function fluidizedSweepGaps(points: TemperatureSweepPoint[]): { notFluidized: number; failed: number } {
  const errors = points.flatMap((point) => (point.error ? [point.error.message] : []));
  const notFluidized = errors.filter((message) => message.includes(OUTSIDE_RANGE)).length;
  return { notFluidized, failed: errors.length - notFluidized };
}
