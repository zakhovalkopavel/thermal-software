import { useMemo } from 'react';
import { XYLineChart } from '@/shared/ui/charts';
import type { ChartAxis, XYLineChartProps, XYSeries } from '@/shared/ui/charts';
import { toVoidFractionSeries } from '../mappers/void-fraction-series.mapper';
import type { VelocitySweepPoint } from '../types/velocity-sweep-point.type';

const X_AXIS: XYLineChartProps['xAxis'] = { title: 'Bed void fraction' };
const Y_AXES: ChartAxis[] = [{ title: 'h', unit: 'W/(m²·K)' }];

export function HtcVoidFractionChart({ points }: { points: VelocitySweepPoint[] }) {
  const series = useMemo<XYSeries[]>(
    () => [{ name: 'h', data: toVoidFractionSeries(points), unit: 'W/(m²·K)', emphasis: true, showMarkers: true }],
    [points],
  );
  return (
    <XYLineChart
      title="Heat-transfer coefficient vs bed void fraction"
      caption="Each point is one flow velocity of the sweep. A faster flow expands the bed and raises its void fraction."
      xAxis={X_AXIS}
      yAxes={Y_AXES}
      series={series}
    />
  );
}
