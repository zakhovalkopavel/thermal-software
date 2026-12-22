import { CHART_THEME, type XYSeries } from '@/shared/ui/charts';
import { SOLUTIONS_UI } from '../constants/solutions-ui.constants';
import type { SolutionPlotProperty } from '../types/solution-plot-property.type';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';

export function toSolutionSweepSeries(
  sweep: SolutionPropertySweepResult,
  property: SolutionPlotProperty,
): XYSeries[] {
  const calculated = sweep.points.flatMap((point) => {
    const value = point[property].value;
    return value === null ? [] : [[point.axisValue, value] as [number, number]];
  });
  return [{
    name: SOLUTIONS_UI.calculatedSeriesName,
    data: calculated,
    color: CHART_THEME.colors[SOLUTIONS_UI.calculatedSeriesColorIndex],
  }];
}
