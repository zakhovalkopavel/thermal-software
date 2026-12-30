import { describe, expect, it } from 'vitest';
import { toQuantityUnits } from '@/shared/units';
import { toDisplayChart } from './to-display-chart.mapper';

const units = toQuantityUnits({ temperatureUnit: 'C', pressureUnit: 'bar' });

describe('toDisplayChart', () => {
  it('converts points, limits, lines and bands of the axes that declare a quantity', () => {
    const chart = toDisplayChart(
      {
        xAxis: { title: 'T', quantity: 'temperature', min: 273.15 },
        yAxes: [{ title: 'Psat', quantity: 'pressure' }, { title: 'Cp', unit: 'J/(kg·K)' }],
        series: [
          { name: 'p', data: [[373.15, 100000]], zones: [{ value: 373.15 }, {}] },
          { name: 'cp', data: [[373.15, 4200]], yAxis: 1 },
        ],
        xPlotLines: [{ value: 373.15, label: 'Tb' }],
        yPlotLines: [{ value: 200000, label: 'P' }],
        xPlotBands: [{ from: 273.15, to: 373.15, label: 'liquid' }],
        markers: [{ name: 'm', points: [[373.15, 100000], { x: 273.15, y: 200000, ref: 'r' }] }],
      },
      units,
    );
    expect(chart.xAxis).toMatchObject({ unit: '°C', min: 0 });
    expect(chart.yAxes.map((axis) => axis.unit)).toEqual(['bar', 'J/(kg·K)']);
    expect(chart.series[0].data).toEqual([[100, 1]]);
    expect(chart.series[0].zones).toEqual([{ value: 100 }, {}]);
    expect(chart.series[1].data).toEqual([[100, 4200]]);
    expect(chart.xPlotLines?.[0].value).toBe(100);
    expect(chart.yPlotLines?.[0].value).toBe(2);
    expect(chart.xPlotBands?.[0]).toMatchObject({ from: 0, to: 100 });
    expect(chart.markers?.[0].points).toEqual([[100, 1], { x: 0, y: 2, ref: 'r' }]);
  });

  it('returns a chart without quantities unchanged', () => {
    const chart = { xAxis: { title: 'x' }, yAxes: [{ title: 'y' }], series: [] };
    expect(toDisplayChart(chart, units)).toBe(chart);
  });
});
