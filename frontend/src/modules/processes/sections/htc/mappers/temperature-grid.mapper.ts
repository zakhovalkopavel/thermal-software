import { HTC_UI } from '../constants/htc-ui.constants';
import type { TemperatureSweepDraft } from '../types/temperature-sweep-draft.type';

/** Throws a user-facing message for an invalid medium-temperature range. */
export function toTemperatureGrid(sweep: TemperatureSweepDraft): number[] {
  const { from_K, to_K, points } = sweep;
  const { minPoints, maxPoints } = HTC_UI.sweep;
  if (from_K === null || to_K === null || points === null) {
    throw new Error('Enter the temperature range and the number of points.');
  }
  if (to_K <= from_K) throw new Error('Temperatures must satisfy from < to.');
  const count = Math.round(points);
  if (count < minPoints || count > maxPoints) throw new Error(`Use ${minPoints}–${maxPoints} points.`);
  const step = (to_K - from_K) / (count - 1);
  return Array.from({ length: count }, (_, index) => from_K + index * step);
}
