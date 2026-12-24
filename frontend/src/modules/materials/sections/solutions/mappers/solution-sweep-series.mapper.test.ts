import { describe, expect, it } from 'vitest';
import { CHART_THEME } from '@/shared/ui/charts';
import { SOLUTIONS_UI } from '../constants/solutions-ui.constants';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';
import { toSolutionSweepSeries } from './solution-sweep-series.mapper';

const emptyPrediction = { flag: 'in_range' as const, value: 1 };

function sweep(): SolutionPropertySweepResult {
  const point = {
    axisValue: 0.1,
    temperatureK: 293.15,
    massFraction: 0.1,
    waterActivity: emptyPrediction,
    meanIonicActivityCoefficient: emptyPrediction,
    density: emptyPrediction,
    viscosity: emptyPrediction,
    thermalConductivity: emptyPrediction,
    heatCapacity: emptyPrediction,
    surfaceTension: { flag: 'in_range' as const, value: 0.075 },
  };
  return {
    solute: 'NaCl',
    pressurePa: 101325,
    axis: 'massFraction',
    temperatureK: 293.15,
    boilingTemperature: emptyPrediction,
    freezeOutConcentration: emptyPrediction,
    saturationConcentration: emptyPrediction,
    boilingSaturation: emptyPrediction,
    points: [point],
    measured: {
      waterActivity: [],
      meanIonicActivityCoefficient: [],
      density: [],
      viscosity: [],
      thermalConductivity: [],
      heatCapacity: [],
      surfaceTension: [{
        temperatureK: 293.15,
        massFraction: 0.14,
        value: 0.07796,
        unit: 'N/m',
        ref: 'AseyevProperties1999',
      }],
    },
  };
}

describe('toSolutionSweepSeries', () => {
  it('plots only the calculated surface-tension curve', () => {
    const series = toSolutionSweepSeries(sweep(), 'surfaceTension');
    expect(series).toHaveLength(1);
    expect(series[0].name).toBe(SOLUTIONS_UI.calculatedSeriesName);
    expect(series[0].data).toEqual([[0.1, 0.075]]);
    expect(series[0].color).toBe(CHART_THEME.colors[SOLUTIONS_UI.calculatedSeriesColorIndex]);
  });

  it('plots a temperature-axis curve in Celsius when that unit is selected', () => {
    const temperatureSweep = { ...sweep(), axis: 'temperature' as const, points: [{
      ...sweep().points[0],
      axisValue: 298.15,
    }] };
    const series = toSolutionSweepSeries(temperatureSweep, 'surfaceTension', 'C');
    expect(series[0].data).toEqual([[25, 0.075]]);
  });
});
