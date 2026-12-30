import type Highcharts from 'highcharts';
import { chartFormat } from './chart.format';
import { CHART_THEME } from '@/shared/ui/charts/config/chart.theme';
import type { ChartAxis } from '@/shared/ui/charts/types/chart-axis.type';
import type { PlotBand } from '@/shared/ui/charts/types/plot-band.type';
import type { PlotLine } from '@/shared/ui/charts/types/plot-line.type';

/** Text runs upwards from the foot of a vertical line. */
const FOOT_LABEL = {
  left: { rotation: -90, verticalAlign: 'bottom', textAlign: 'left', x: -4, y: -6 },
  right: { rotation: -90, verticalAlign: 'bottom', textAlign: 'left', x: 11, y: -6 },
} as const;

export function buildAxisOptions(
  axis: ChartAxis,
  plotLines: PlotLine[] = [],
  plotBands: PlotBand[] = [],
  labelAlign: 'left' | 'right' = 'left',
): Highcharts.XAxisOptions & Highcharts.YAxisOptions {
  const logarithmic = axis.type === 'logarithmic';
  return {
    type: logarithmic ? 'logarithmic' : 'linear',
    // `null` clears the limits of the previous view; a missing key would keep them on update.
    min: axis.min ?? null,
    max: axis.max ?? null,
    opposite: axis.opposite,
    title: { text: chartFormat.axisTitle(axis.title, axis.unit) },
    ...(logarithmic
      ? {
          minorTickInterval: 0.1,
          labels: {
            formatter() {
              return chartFormat.logTick(Number(this.value));
            },
          },
        }
      : {}),
    plotLines: plotLines.map((line) => ({
      value: line.value,
      color: line.color ?? CHART_THEME.mutedColor,
      dashStyle: line.dashStyle ?? 'Dash',
      width: 1,
      zIndex: 4,
      label: {
        text: line.label,
        align: labelAlign,
        ...(line.footLabelSide ? FOOT_LABEL[line.footLabelSide] : {}),
        style: { fontSize: '10px', color: line.footLabelSide ? CHART_THEME.textColor : CHART_THEME.mutedColor },
      },
    })),
    plotBands: plotBands.map((band) => ({
      from: band.from,
      to: band.to,
      color: band.color ?? CHART_THEME.bandColor,
      label: {
        text: band.label,
        style: { fontSize: '10px', color: CHART_THEME.mutedColor },
        // A narrow band clips a horizontal name; a turned name stays readable beside it.
        ...(band.overflow ? { inside: false, rotation: 0, allowOverlap: true, align: 'left', x: 6 } : {}),
      },
    })),
  };
}
