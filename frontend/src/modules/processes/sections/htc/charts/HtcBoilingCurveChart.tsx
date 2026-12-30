import type { ReactNode } from 'react';
import { formatValue } from '@/shared/ui/calc';
import { XYLineChart } from '@/shared/ui/charts';
import type { XYSeries } from '@/shared/ui/charts';
import { HTC_BOILING_CURVE } from '../constants/htc-boiling-curve.constants';
import { htcRegimeMarks } from '../mappers/htc-regime-marks.mapper';
import type { HtcDevelopedWindow } from '../types/htc-developed-window.type';
import { htcTemperatureUnitLabel } from '../mappers/htc-temperature-unit-label.mapper';
import { kelvinToHtcTemperature } from '../mappers/kelvin-to-htc-temperature.mapper';
import type { BoilingCurve } from '../types/boiling-curve.type';
import type { HtcCurveQuantity } from '../types/htc-curve-quantity.type';
import type { HtcMeasuredGroup } from '../types/htc-measured-group.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';

export function HtcBoilingCurveChart({
  curve,
  groups,
  quantity,
  logarithmic,
  temperatureUnit,
  developed,
  subtitle,
  actions,
}: {
  curve: BoilingCurve;
  groups: HtcMeasuredGroup[];
  quantity: HtcCurveQuantity;
  logarithmic: boolean;
  temperatureUnit: HtcTemperatureUnit;
  developed?: HtcDevelopedWindow;
  subtitle: ReactNode;
  actions: ReactNode;
}) {
  const flux = quantity === 'flux';
  const T_sat_K = curve.T_sat_K;
  const { peak, minimum } = curve;
  const pick = (row: { q_W_m2: number; h_W_m2K: number }) => (flux ? row.q_W_m2 : row.h_W_m2K);
  const unit = flux ? 'W/m²' : 'W/(m²·K)';
  const type = logarithmic ? 'logarithmic' as const : 'linear' as const;
  // Without a saturation temperature the points can only be placed by their superheat.
  const xOf = (deltaT_K: number) => (
    T_sat_K === undefined ? deltaT_K : kelvinToHtcTemperature(T_sat_K + deltaT_K, temperatureUnit)
  );
  const calculated: [number, number][] = curve.points.map((point) => [
    kelvinToHtcTemperature(point.T_wall_K, temperatureUnit), pick(point),
  ]);
  const marks = htcRegimeMarks(curve, temperatureUnit, developed);
  const first = calculated[0]?.[0];
  const last = calculated[calculated.length - 1]?.[0];
  const series: XYSeries[] = calculated.length > 0
    ? [{ name: HTC_BOILING_CURVE.curveName, data: calculated, unit, emphasis: true, showMarkers: false }]
    : [];
  const color = (group: HtcMeasuredGroup) => {
    const palette = group.sameWall ? HTC_BOILING_CURVE.sameWallColors : HTC_BOILING_CURVE.otherWallColors;
    return palette[groups.filter((item) => item.sameWall === group.sameWall).indexOf(group) % palette.length];
  };

  return (
    <XYLineChart
      title={flux ? HTC_BOILING_CURVE.fluxTitle : HTC_BOILING_CURVE.coefficientTitle}
      subtitle={subtitle}
      caption={HTC_BOILING_CURVE.caption + (marks.lines.length > 0 ? HTC_BOILING_CURVE.linesCaption : '')
        + (curve.peak && curve.minimum ? ` ${HTC_BOILING_CURVE.pointsCaption}` : '')}
      actions={actions}
      height={HTC_BOILING_CURVE.height}
      xAxis={T_sat_K === undefined
        ? { title: HTC_BOILING_CURVE.superheatAxis, unit: 'K', type }
        : {
            title: HTC_BOILING_CURVE.temperatureAxis,
            unit: htcTemperatureUnitLabel(temperatureUnit),
            ...(calculated.length > 1 ? { min: first - (last - first) * HTC_BOILING_CURVE.axisMarginShare } : {}),
            tooltipExtra: (x: number) => {
              const superheat = x - kelvinToHtcTemperature(T_sat_K, temperatureUnit);
              return `${formatValue(Math.abs(superheat))} K ${superheat < 0 ? 'below' : 'above'} saturation`;
            },
          }}
      yAxes={[{ title: flux ? 'q' : 'h', unit, type }]}
      series={series}
      xPlotLines={marks.lines}
      xPlotBands={marks.bands}
      markers={[
        ...groups.map((group) => ({
          name: group.name,
          color: color(group),
          radius: HTC_BOILING_CURVE.measuredRadius,
          points: group.points.map((point) => [xOf(point.deltaT_K), pick(point)] as [number, number]),
        })),
        ...(peak ? [{ name: HTC_BOILING_CURVE.peakName, color: '#c62828', points: [[xOf(peak.deltaT_K), pick(peak)] as [number, number]] }] : []),
        ...(minimum ? [{ name: HTC_BOILING_CURVE.minimumName, color: '#1565c0', points: [[xOf(minimum.deltaT_K), pick(minimum)] as [number, number]] }] : []),
      ]}
      tooltipShared={false}
    />
  );
}
