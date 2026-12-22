import { CHART_THEME, type XYLineChartProps, type XYMarkerPoint } from '@/shared/ui/charts';
import { SOLUTIONS_UI } from '../constants/solutions-ui.constants';
import type { SolutionPlotProperty } from '../types/solution-plot-property.type';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';

export function toSolutionSweepMarkers(
  sweep: SolutionPropertySweepResult,
  property: SolutionPlotProperty,
): NonNullable<XYLineChartProps['markers']> {
  const points: XYMarkerPoint[] = (sweep.measured?.[property] ?? []).flatMap((point) => {
    const x = sweep.axis === 'temperature' ? point.temperatureK : point.massFraction;
    if (!Number.isFinite(x) || !Number.isFinite(point.value)) return [];
    return [{ x, y: point.value, ref: point.ref }];
  });
  if (points.length === 0) return [];
  return [{
    name: SOLUTIONS_UI.measuredSeriesName,
    points,
    color: CHART_THEME.colors[SOLUTIONS_UI.measuredSeriesColorIndex],
  }];
}
