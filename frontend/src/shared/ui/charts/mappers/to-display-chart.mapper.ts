import type { QuantityUnits } from '@/shared/units';
import type { ChartAxis } from '@/shared/ui/charts/types/chart-axis.type';
import type { XYLineChartProps } from '@/shared/ui/charts/types/xy-line-chart-props.type';

type ChartData = Pick<
  XYLineChartProps,
  'xAxis' | 'yAxes' | 'series' | 'xPlotLines' | 'yPlotLines' | 'xPlotBands' | 'markers'
>;

/**
 * Chart data in display units: every axis with a `quantity` is converted from K or Pa together with
 * its points, limits, lines and bands. Charts without a quantity are returned unchanged.
 */
export function toDisplayChart(chart: ChartData, units: QuantityUnits): ChartData {
  const { xAxis, yAxes } = chart;
  if (!xAxis.quantity && !yAxes.some((axis) => axis.quantity)) return chart;

  const convert = (axis: ChartAxis | undefined, value: number) =>
    axis?.quantity ? units[axis.quantity].toDisplay(value) : value;
  const convertAxis = <T extends ChartAxis>(axis: T): T =>
    axis.quantity
      ? {
          ...axis,
          unit: units[axis.quantity].symbol,
          min: axis.min === undefined ? undefined : convert(axis, axis.min),
          max: axis.max === undefined ? undefined : convert(axis, axis.max),
        }
      : axis;
  const toX = (x: number) => convert(xAxis, x);

  return {
    xAxis: convertAxis(xAxis),
    yAxes: yAxes.map(convertAxis),
    series: chart.series.map((item) => {
      const axis = yAxes[item.yAxis ?? 0];
      return {
        ...item,
        unit: axis?.quantity ? undefined : item.unit,
        data: item.data.map(([x, y]): [number, number] => [toX(x), convert(axis, y)]),
        zones: item.zones?.map((zone) => ({
          ...zone,
          ...(zone.value === undefined ? {} : { value: toX(zone.value) }),
        })),
      };
    }),
    xPlotLines: chart.xPlotLines?.map((line) => ({ ...line, value: toX(line.value) })),
    yPlotLines: chart.yPlotLines?.map((line) => ({ ...line, value: convert(yAxes[0], line.value) })),
    xPlotBands: chart.xPlotBands?.map((band) => ({ ...band, from: toX(band.from), to: toX(band.to) })),
    markers: chart.markers?.map((marker) => {
      const axis = yAxes[marker.yAxis ?? 0];
      return {
        ...marker,
        points: marker.points.map((point) =>
          Array.isArray(point)
            ? ([toX(point[0]), convert(axis, point[1])] as [number, number])
            : { ...point, x: toX(point.x), y: convert(axis, point.y) },
        ),
      };
    }),
  };
}
