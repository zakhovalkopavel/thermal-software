import { useMemo } from 'react';
import { XYLineChart } from '@/shared/ui/charts';
import type { ChartAxis, XYLineChartProps, XYSeries } from '@/shared/ui/charts';
import { HTC_UI } from '../constants/htc-ui.constants';
import { toVelocitySweepSeries } from '../mappers/velocity-sweep-series.mapper';
import { toVoidFractionSeries } from '../mappers/void-fraction-series.mapper';
import type { VelocitySweepPoint } from '../types/velocity-sweep-point.type';

const X_AXIS: XYLineChartProps['xAxis'] = { title: HTC_UI.flowVelocityLabel, unit: 'm/s' };
const Y_AXES: ChartAxis[] = [
  { title: 'h', unit: 'W/(m²·K)' },
  { title: 'Bed void fraction', min: 0, max: 1, opposite: true },
];

/** h and bed void fraction of a fluidized bed against flow velocity. */
export function HtcFluidizedVelocityChart({ points }: { points: VelocitySweepPoint[] }) {
  const series = useMemo<XYSeries[]>(
    () => [
      { name: 'h', data: toVelocitySweepSeries(points).h, unit: 'W/(m²·K)', emphasis: true, showMarkers: true },
      { name: 'Bed void fraction', data: toVoidFractionSeries(points), yAxis: 1, dashStyle: 'Dash' },
    ],
    [points],
  );
  return (
    <XYLineChart
      title={HTC_UI.flowVelocityChartTitle}
      caption="A faster flow expands the bed and raises its void fraction."
      xAxis={X_AXIS}
      yAxes={Y_AXES}
      series={series}
    />
  );
}
