import { linearAxisPadLimits } from '@/shared/ui/charts/mappers/linear-axis-pad-limits.mapper';
import type { ChartAxis } from '@/shared/ui/charts/types/chart-axis.type';

/** Apply the linear pad unless the axis is logarithmic or already has explicit ends. */
export function withLinearAxisPad(axis: ChartAxis, values: number[]): ChartAxis {
  if (axis.type === 'logarithmic') return axis;
  if (axis.min !== undefined || axis.max !== undefined) return axis;
  const limits = linearAxisPadLimits(values);
  if (!limits) return axis;
  return { ...axis, min: limits.min, max: limits.max };
}
