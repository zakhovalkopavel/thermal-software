import { useMemo } from 'react';
import type Highcharts from 'highcharts';
import { buildAxisOptions } from '@/shared/ui/charts/mappers/build-axis-options';
import { chartFormat } from '@/shared/ui/charts/mappers/chart.format';
import { withLinearAxisPad } from '@/shared/ui/charts/mappers/with-linear-axis-pad.mapper';
import { toDisplayChart } from '@/shared/ui/charts/mappers/to-display-chart.mapper';
import { useQuantityUnits } from '@/shared/units';
import { CHART_THEME } from '@/shared/ui/charts/config/chart.theme';
import { ChartCard } from './ChartCard';
import type { ChartTableData } from '@/shared/ui/charts/types/chart-table-data.type';
import type { XYLineChartProps } from '@/shared/ui/charts/types/xy-line-chart-props.type';
import type { XYMarkerPoint } from '@/shared/ui/charts/types/xy-marker-point.type';

const MARKER_POINT_LIMIT = 25;

type SeriesCustom = { unit?: string };
type MarkerPointCustom = { ref?: string };

function markerXY(point: [number, number] | XYMarkerPoint): XYMarkerPoint {
  return Array.isArray(point) ? { x: point[0], y: point[1] } : point;
}

export function XYLineChart(props: XYLineChartProps) {
  const { tooltipPointExtra, tooltipShared = true } = props;
  const units = useQuantityUnits();

  const { options, table } = useMemo(() => {
    const { xAxis, yAxes, series, xPlotLines, yPlotLines, xPlotBands, markers = [] } = toDisplayChart(
      {
        xAxis: props.xAxis,
        yAxes: props.yAxes,
        series: props.series,
        xPlotLines: props.xPlotLines,
        yPlotLines: props.yPlotLines,
        xPlotBands: props.xPlotBands,
        markers: props.markers,
      },
      units,
    );
    const xLog = xAxis.type === 'logarithmic';
    const yLog = (index = 0) => yAxes[index]?.type === 'logarithmic';
    const valid = (points: [number, number][], axisIndex?: number) =>
      points.filter(
        ([x, y]) => Number.isFinite(x) && Number.isFinite(y) && (!xLog || x > 0) && (!yLog(axisIndex) || y > 0),
      );
    const unitOf = (axisIndex = 0, unit?: string) => unit ?? yAxes[axisIndex]?.unit;

    const lineSeries: Highcharts.SeriesOptionsType[] = series.map((item) => ({
      type: 'line',
      name: item.name,
      data: valid(item.data, item.yAxis),
      color: item.color,
      dashStyle: item.dashStyle,
      yAxis: item.yAxis ?? 0,
      lineWidth: item.emphasis ? CHART_THEME.emphasisLineWidth : CHART_THEME.lineWidth,
      zIndex: item.emphasis ? 3 : 1,
      ...(item.zones ? { zoneAxis: 'x' as const, zones: item.zones } : {}),
      step: item.step,
      marker: { enabled: item.showMarkers ?? item.data.length <= MARKER_POINT_LIMIT, radius: 3 },
      custom: { unit: unitOf(item.yAxis, item.unit) } satisfies SeriesCustom,
    }));

    const markerSeries: Highcharts.SeriesOptionsType[] = markers.map((marker) => ({
      type: 'scatter',
      name: marker.name,
      data: marker.points
        .map(markerXY)
        .filter((point) => (
          Number.isFinite(point.x)
          && Number.isFinite(point.y)
          && (!xLog || point.x > 0)
          && (!yLog(marker.yAxis) || point.y > 0)
        ))
        .map((point) => ({
          x: point.x,
          y: point.y,
          custom: { ref: point.ref } satisfies MarkerPointCustom,
        })),
      color: marker.color ?? CHART_THEME.textColor,
      yAxis: marker.yAxis ?? 0,
      zIndex: marker.radius ? 2 : 5,
      marker: marker.radius ? { symbol: 'circle', radius: marker.radius } : { symbol: 'diamond', radius: 6 },
      custom: { unit: unitOf(marker.yAxis) } satisfies SeriesCustom,
    }));

    const yValuesOf = (axisIndex: number) => [
      ...series
        .filter((item) => (item.yAxis ?? 0) === axisIndex)
        .flatMap((item) => valid(item.data, item.yAxis).map(([, y]) => y)),
      ...markers
        .filter((marker) => (marker.yAxis ?? 0) === axisIndex)
        .flatMap((marker) =>
          marker.points
            .map(markerXY)
            .filter(
              (point) =>
                Number.isFinite(point.y) && (!yLog(marker.yAxis) || point.y > 0),
            )
            .map((point) => point.y),
        ),
    ];

    const chartOptions: Highcharts.Options = {
      chart: { type: 'line' },
      xAxis: { ...buildAxisOptions(xAxis, xPlotLines, xPlotBands), gridLineWidth: 1 },
      yAxis: yAxes.map((axis, index) =>
        buildAxisOptions(withLinearAxisPad(axis, yValuesOf(index)), index === 0 ? yPlotLines : [], [], 'right'),
      ),
      legend: { enabled: series.length + markers.length > 1 },
      tooltip: {
        shared: tooltipShared,
        useHTML: true,
        formatter() {
          const x = Number(this.x);
          const extra = xAxis.tooltipExtra ? ` (${xAxis.tooltipExtra(x)})` : '';
          const points = this.points ?? [this];
          const lines = points.map((point) => {
            const y = Number(point.y);
            const unit = (point.series.options.custom as SeriesCustom | undefined)?.unit;
            const pointExtra = tooltipPointExtra ? ` ${tooltipPointExtra(y, point.series.name)}` : '';
            const hovered = point.point ?? point;
            const ref = (hovered.options as { custom?: MarkerPointCustom } | undefined)?.custom?.ref;
            const refExtra = ref ? ` (${ref})` : '';
            return `${chartFormat.marker(point.color)} ${point.series.name}: <b>${chartFormat.value(y, unit)}</b>${pointExtra}${refExtra}`;
          });
          return [`<b>${xAxis.title}: ${chartFormat.value(x, xAxis.unit)}</b>${extra}`, ...lines].join('<br/>');
        },
      },
      series: [...lineSeries, ...markerSeries],
    };

    const xs = [...new Set(series.flatMap((item) => item.data.map(([x]) => x)))].sort((a, b) => a - b);
    const lookup = series.map((item) => new Map(item.data.map(([x, y]) => [x, y])));
    const tableData: ChartTableData = {
      columns: [
        chartFormat.axisTitle(xAxis.title, xAxis.unit),
        ...series.map((item) => chartFormat.axisTitle(item.name, unitOf(item.yAxis, item.unit))),
      ],
      rows: xs.map((x) => [x, ...lookup.map((map) => map.get(x) ?? null)]),
    };

    return { options: chartOptions, table: tableData };
  }, [
    props.xAxis,
    props.yAxes,
    props.series,
    props.xPlotLines,
    props.yPlotLines,
    props.xPlotBands,
    props.markers,
    tooltipPointExtra,
    tooltipShared,
    units,
  ]);

  return <ChartCard {...props} options={options} table={table} />;
}
