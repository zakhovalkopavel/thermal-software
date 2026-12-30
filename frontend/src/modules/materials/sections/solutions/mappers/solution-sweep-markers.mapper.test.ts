import { describe, expect, it } from 'vitest';
import { CHART_THEME } from '@/shared/ui/charts';
import { SOLUTIONS_UI } from '../constants/solutions-ui.constants';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';
import { toSolutionSweepMarkers } from './solution-sweep-markers.mapper';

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

describe('toSolutionSweepMarkers', () => {
  it('plots measured surface tension as points with the literature ref', () => {
    const markers = toSolutionSweepMarkers(sweep(), 'surfaceTension');
    expect(markers).toHaveLength(1);
    expect(markers[0].name).toBe(SOLUTIONS_UI.measuredSeriesName);
    expect(markers[0].color).toBe(CHART_THEME.colors[SOLUTIONS_UI.measuredSeriesColorIndex]);
    expect(markers[0].points).toEqual([{
      x: 0.14,
      y: 0.07796,
      ref: 'AseyevProperties1999',
    }]);
  });
});
