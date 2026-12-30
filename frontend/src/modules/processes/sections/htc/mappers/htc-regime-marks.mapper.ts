import type { PlotLine } from '@/shared/ui/charts';
import { HTC_BOILING_CURVE } from '../constants/htc-boiling-curve.constants';
import type { BoilingCurve } from '../types/boiling-curve.type';
import type { HtcDevelopedWindow } from '../types/htc-developed-window.type';
import type { HtcRegimeMarks } from '../types/htc-regime-marks.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { formatHtcTemperature } from './format-htc-temperature.mapper';
import { kelvinToHtcTemperature } from './kelvin-to-htc-temperature.mapper';

/** Saturation (dotted) and regime switches (dashed), with the regime names between them. */
export function htcRegimeMarks(
  curve: BoilingCurve,
  unit: HtcTemperatureUnit,
  developed: HtcDevelopedWindow = {},
): HtcRegimeMarks {
  const { T_sat_K, onset, peak, minimum, points } = curve;
  if (T_sat_K === undefined) return { lines: [], bands: [] };
  const names = HTC_BOILING_CURVE.lines;
  const line = (kelvin: number, name: string, dashStyle: PlotLine['dashStyle']): PlotLine => ({
    value: kelvinToHtcTemperature(kelvin, unit),
    label: `${name} ${formatHtcTemperature(kelvin, unit)}`,
    footLabelSide: 'right',
    dashStyle,
    color: dashStyle === 'Dot' ? HTC_BOILING_CURVE.saturationColor : HTC_BOILING_CURVE.switchColor,
  });
  const apart = (a: number, b: number | undefined) => b === undefined || Math.abs(a - b) >= HTC_BOILING_CURVE.coincide_K;
  const start_K = developed.minimum_K;
  const end_K = developed.maximum_K;
  const lines = [
    { ...line(T_sat_K, onset || !peak ? names.saturation : names.saturationOnset, 'Dot'), footLabelSide: 'left' as const },
    ...(onset ? [line(onset.T_wall_K, names.onset, 'Dash')] : []),
    ...(start_K !== undefined && apart(start_K, onset?.T_wall_K) && apart(start_K, T_sat_K)
      ? [line(start_K, names.developedStart, 'Dash')] : []),
    ...(peak ? [line(peak.T_wall_K, names.peak, 'Dash')] : []),
    ...(end_K !== undefined && apart(end_K, peak?.T_wall_K) ? [line(end_K, names.developedEnd, 'Dash')] : []),
    ...(minimum ? [line(minimum.T_wall_K, names.minimum, 'Dash')] : []),
  ];
  if (!peak || !minimum || points.length === 0) return { lines, bands: [] };
  const first = points[0].T_wall_K;
  const last = points[points.length - 1].T_wall_K;
  const boil = onset?.T_wall_K ?? T_sat_K;
  const floor = start_K !== undefined && start_K > boil ? start_K : boil;
  const ceiling = end_K !== undefined && end_K > floor && end_K < peak.T_wall_K ? end_K : peak.T_wall_K;
  const ranges = [
    { from: first, to: boil, label: 'convection', color: 'transparent' },
    ...(floor > boil ? [{ from: Math.max(first, boil), to: floor, label: 'nucleate' }] : []),
    { from: Math.max(first, floor), to: ceiling, label: 'developed nucleate' },
    ...(ceiling < peak.T_wall_K ? [{ from: ceiling, to: peak.T_wall_K, label: 'nucleate' }] : []),
    { from: peak.T_wall_K, to: minimum.T_wall_K, label: 'transition', color: 'transparent' },
    { from: minimum.T_wall_K, to: last, label: 'film' },
  ];
  const bands = ranges.filter((range) => range.to > range.from).map((range) => {
    const wide = (range.to - range.from) / (last - first) >= HTC_BOILING_CURVE.labelledBandShare;
    const developed = range.label === 'developed nucleate';
    return {
      ...range,
      from: kelvinToHtcTemperature(range.from, unit),
      to: kelvinToHtcTemperature(range.to, unit),
      label: developed || wide ? range.label : '',
      ...(developed && !wide ? { overflow: true } : {}),
    };
  });
  return { lines, bands };
}
