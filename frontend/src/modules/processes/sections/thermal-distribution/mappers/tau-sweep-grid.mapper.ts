import { THERMAL_UI } from '../constants/thermal-ui.constants';

/** Evenly spaced τ from 0 to τ_max inclusive (count points). Throws for invalid input. */
export function toTauSweepGrid(tauMax: number | null, points: number | null): number[] {
  const { minPoints, maxPoints } = THERMAL_UI.averageSweep;
  if (tauMax === null || tauMax <= 0) throw new Error('Enter a positive end time.');
  if (points === null) throw new Error('Enter the number of points.');
  const count = Math.round(points);
  if (count < minPoints || count > maxPoints) throw new Error(`Use ${minPoints}–${maxPoints} points.`);
  return Array.from({ length: count }, (_, index) => (tauMax * index) / (count - 1));
}
