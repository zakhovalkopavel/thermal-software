import { CHART_THEME, type XYSeries } from '@/shared/ui/charts';
import { SOLUTIONS_UI } from '../constants/solutions-ui.constants';
import { kelvinToSolutionTemperature } from './kelvin-to-solution-temperature.mapper';
import type { SolutionPlotProperty } from '../types/solution-plot-property.type';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';
import type { SolutionTemperatureUnit } from '../types/solution-temperature-unit.type';

export function toSolutionSweepSeries(
  sweep: SolutionPropertySweepResult,
  property: SolutionPlotProperty,
  temperatureUnit: SolutionTemperatureUnit = 'K',
): XYSeries[] {
  const calculated = sweep.points.flatMap((point) => {
    const value = point[property].value;
    if (value === null) return [];
    const x = sweep.axis === 'temperature'
      ? kelvinToSolutionTemperature(point.axisValue, temperatureUnit)
      : point.axisValue;
    return [[x, value] as [number, number]];
  });
  return [{
    name: SOLUTIONS_UI.calculatedSeriesName,
    data: calculated,
    color: CHART_THEME.colors[SOLUTIONS_UI.calculatedSeriesColorIndex],
  }];
}
