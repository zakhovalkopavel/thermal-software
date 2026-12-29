import { useMemo } from 'react';
import { XYLineChart } from '@/shared/ui/charts';
import type { ChartAxis, XYLineChartProps, XYSeries } from '@/shared/ui/charts';
import { HTC_UI } from '../constants/htc-ui.constants';
import { toReLimitPlotLines } from '../mappers/re-limit-plot-lines.mapper';
import { toVelocitySweepSeries } from '../mappers/velocity-sweep-series.mapper';
import type { HtcVelocityChartProps } from '../types/htc-velocity-chart-props.type';

const X_AXIS: XYLineChartProps['xAxis'] = { title: HTC_UI.flowVelocityLabel, unit: 'm/s' };
const Y_AXES: ChartAxis[] = [
  { title: 'h', unit: 'W/(m²·K)' },
  { title: 'Re', type: 'logarithmic', opposite: true },
];
const H_AXIS = Y_AXES.slice(0, 1);

export function HtcVelocityChart({ points, correlation, showRe = true }: HtcVelocityChartProps) {
  const series = useMemo<XYSeries[]>(() => {
    const { h, re } = toVelocitySweepSeries(points);
    const hSeries: XYSeries = { name: 'h', data: h, unit: 'W/(m²·K)', emphasis: true, showMarkers: true };
    return showRe ? [hSeries, { name: 'Re', data: re, yAxis: 1, dashStyle: 'Dash' }] : [hSeries];
  }, [points, showRe]);
  const limits = useMemo(() => (showRe ? toReLimitPlotLines(points, correlation) : []), [points, correlation, showRe]);

  return (
    <XYLineChart
      title={HTC_UI.flowVelocityChartTitle}
      caption={
        !showRe
          ? undefined
          : correlation?.Re
            ? `Vertical lines: velocities at the Re bounds of ${correlation.title ?? correlation.name}.`
            : 'Select a correlation with an Re range to mark its validity limits.'
      }
      xAxis={X_AXIS}
      yAxes={showRe ? Y_AXES : H_AXIS}
      series={series}
      xPlotLines={limits}
    />
  );
}
