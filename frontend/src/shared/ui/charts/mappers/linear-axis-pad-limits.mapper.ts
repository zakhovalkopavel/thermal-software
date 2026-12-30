import { LINEAR_AXIS_PAD } from '@/shared/ui/charts/constants/linear-axis-pad.constants';
import type { AxisLimits } from '@/shared/ui/charts/types/axis-limits.type';

/**
 * Axis ends at least 20 % below the smallest value and 20 % above the largest.
 * A constant series then stays a flat line instead of filling the plot with numerical noise.
 */
export function linearAxisPadLimits(values: number[]): AxisLimits | null {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length === 0) return null;

  const dataMin = Math.min(...finite);
  const dataMax = Math.max(...finite);
  const min = dataMin - LINEAR_AXIS_PAD.relative * Math.abs(dataMin);
  const max = dataMax + LINEAR_AXIS_PAD.relative * Math.abs(dataMax);
  if (min === max) return null;
  return { min, max };
}
