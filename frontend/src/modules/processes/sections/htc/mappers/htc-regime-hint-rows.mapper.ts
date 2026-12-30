import { formatValue } from '@/shared/ui/calc';
import { HTC_REGIME_RANGE } from '../constants/htc-regime-range.constants';
import type { HtcRegimeHintRow } from '../types/htc-regime-hint-row.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import type { RegimeHint } from '../types/regime-hint.type';
import { formatHtcTemperature } from './format-htc-temperature.mapper';
import { htcMethodLabel } from './htc-method-label.mapper';

/** Rows of the results hint table: probable regime, Tsat, Leidenfrost, notes, self-regulated limits, windows, CHF and MHF. */
export function htcRegimeHintRows(
  hint: RegimeHint,
  unit: HtcTemperatureUnit,
  options: { followForm?: boolean; solutionNote?: string } = {},
): HtcRegimeHintRow[] {
  const rows: HtcRegimeHintRow[] = [];
  const Tsat = hint.boilingTemperature_K;
  const Tcrit = hint.criticalTemperature_K;
  const Tleid = hint.leidenfrostTemperature_K;
  const floor = hint.nucleateMinimumTemperature_K ?? Tsat;
  const ceiling = hint.nucleateMaximumTemperature_K ?? Tcrit;
  const developed = floor !== undefined && ceiling !== undefined
    ? orderedWindow(floor, ceiling)
    : undefined;
  const selfRegulated = hint.nucleateMaximumTemperature_K !== undefined && floor !== undefined
    ? orderedWindow(floor, hint.nucleateMaximumTemperature_K)
    : undefined;
  const Tmin = floor;
  const Tmax = developed?.upper;
  const activeKey =
    hint.regime && hint.regime in HTC_REGIME_RANGE.regimeWindowKey
      ? HTC_REGIME_RANGE.regimeWindowKey[hint.regime as keyof typeof HTC_REGIME_RANGE.regimeWindowKey]
      : undefined;
  rows.push({
    key: 'probable',
    label: HTC_REGIME_RANGE.probableRegime,
    value: hint.regime ?? HTC_REGIME_RANGE.undetermined,
    emphasis: true,
  });
  if (Tsat !== undefined) {
    rows.push({
      key: HTC_REGIME_RANGE.boilingTemperatureKey,
      label: 'Tsat',
      value: formatHtcTemperature(Tsat, unit),
      satLabel: true,
    });
  }
  if (Tleid !== undefined) {
    rows.push({
      key: 'leidenfrost',
      label: HTC_REGIME_RANGE.minimumWall,
      value: withMethod(formatHtcTemperature(Tleid, unit), hint.leidenfrostMethod),
    });
  }
  if (Tcrit !== undefined) {
    rows.push({
      key: 'peakWall',
      label: HTC_REGIME_RANGE.peakWall,
      value: withMethod(formatHtcTemperature(Tcrit, unit), hint.criticalMethod),
    });
  }
  if (hint.missingBoundaries.length > 0) {
    rows.push({
      key: 'missing',
      label: HTC_REGIME_RANGE.missing,
      value: hint.missingBoundaries.join(' '),
    });
  }
  if (hint.notes.length > 0) {
    rows.push({
      key: 'notes',
      label: HTC_REGIME_RANGE.notes,
      value: hint.notes.join(' '),
    });
  }
  if (options.followForm) {
    rows.push({
      key: 'form',
      label: HTC_REGIME_RANGE.formRegime,
      value: HTC_REGIME_RANGE.formFollows,
    });
  }
  if (options.solutionNote) {
    rows.push({
      key: 'solution',
      label: HTC_REGIME_RANGE.notes,
      value: options.solutionNote,
    });
  }
  if (Tmin !== undefined) {
    rows.push({
      key: 'convection',
      label: HTC_REGIME_RANGE.convection,
      value: `${HTC_REGIME_RANGE.convectionWindow} ${formatHtcTemperature(Tmin, unit)}`,
      emphasis: activeKey === 'convection',
    });
  }
  if (selfRegulated !== undefined) {
    rows.push({
      key: 'selfRegulated',
      label: HTC_REGIME_RANGE.selfRegulatedNucleate,
      value: `${formatHtcTemperature(selfRegulated.lower, unit)}${HTC_REGIME_RANGE.windowJoin}${formatHtcTemperature(selfRegulated.upper, unit)}`,
      emphasis: activeKey === 'nucleate',
    });
  }
  if (developed !== undefined) {
    rows.push({
      key: 'nucleate',
      label: HTC_REGIME_RANGE.developedNucleate,
      value: `${formatHtcTemperature(developed.lower, unit)}${HTC_REGIME_RANGE.windowJoin}${formatHtcTemperature(developed.upper, unit)}`,
      emphasis: activeKey === 'nucleate',
    });
  }
  if (Tmax !== undefined && Tleid !== undefined) {
    rows.push({
      key: 'transition',
      label: HTC_REGIME_RANGE.transition,
      value: `${formatHtcTemperature(Tmax, unit)}${HTC_REGIME_RANGE.windowJoin}${formatHtcTemperature(Tleid, unit)}`,
      emphasis: activeKey === 'transition',
    });
  }
  if (Tleid !== undefined) {
    rows.push({
      key: 'film',
      label: HTC_REGIME_RANGE.film,
      value: `${HTC_REGIME_RANGE.filmWindow} ${formatHtcTemperature(Tleid, unit)}`,
      emphasis: activeKey === 'film',
    });
  }
  if (hint.boilingCurve) {
    rows.push({
      key: 'curve',
      label: HTC_REGIME_RANGE.curveCoefficient,
      value: `${formatValue(hint.boilingCurve.h_W_m2K)} ${HTC_REGIME_RANGE.coefficientUnit}`,
    });
  }
  if (hint.q_crit_W_m2 !== undefined) {
    rows.push({
      key: 'qCrit',
      label: HTC_REGIME_RANGE.criticalHeatFlux,
      value: withMethod(`${formatValue(hint.q_crit_W_m2)} ${HTC_REGIME_RANGE.fluxUnit}`, hint.q_crit_method),
    });
  }
  if (hint.q_min_W_m2 !== undefined) {
    rows.push({
      key: 'qMin',
      label: HTC_REGIME_RANGE.minimumHeatFlux,
      value: withMethod(`${formatValue(hint.q_min_W_m2)} ${HTC_REGIME_RANGE.fluxUnit}`, hint.q_min_method),
    });
  }
  return rows;
}

function withMethod(value: string, method: string | undefined): string {
  const label = htcMethodLabel(method);
  return label ? `${value} (${label})` : value;
}

function orderedWindow(first_K: number, second_K: number): { lower: number; upper: number } {
  return first_K <= second_K
    ? { lower: first_K, upper: second_K }
    : { lower: second_K, upper: first_K };
}
