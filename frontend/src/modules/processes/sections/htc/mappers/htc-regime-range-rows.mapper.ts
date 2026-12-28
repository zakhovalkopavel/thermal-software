import type { HtcRegimeRangeRow } from '../types/htc-regime-range-row.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import type { RegimeHint } from '../types/regime-hint.type';
import { HTC_REGIME_RANGE } from '../constants/htc-regime-range.constants';
import { formatHtcTemperature } from './format-htc-temperature.mapper';

/** Surface-temperature windows for the boiling-curve regimes. */
export function htcRegimeRangeRows(
  hint: RegimeHint,
  unit: HtcTemperatureUnit,
): HtcRegimeRangeRow[] {
  const rows: HtcRegimeRangeRow[] = [];
  const Tsat = hint.boilingTemperature_K;
  const Tcrit = hint.criticalTemperature_K;
  const Tleid = hint.leidenfrostTemperature_K;
  if (Tsat !== undefined) {
    rows.push({
      regime: HTC_REGIME_RANGE.convection,
      window: `${HTC_REGIME_RANGE.convectionWindow} ${formatHtcTemperature(Tsat, unit)}`,
    });
  }
  if (Tsat !== undefined && Tcrit !== undefined) {
    rows.push({
      regime: HTC_REGIME_RANGE.developedNucleate,
      window: `${formatHtcTemperature(Tsat, unit)}${HTC_REGIME_RANGE.windowJoin}${formatHtcTemperature(Tcrit, unit)}`,
    });
  }
  if (Tcrit !== undefined && Tleid !== undefined) {
    rows.push({
      regime: HTC_REGIME_RANGE.transition,
      window: `${formatHtcTemperature(Tcrit, unit)}${HTC_REGIME_RANGE.windowJoin}${formatHtcTemperature(Tleid, unit)}`,
    });
  }
  if (Tleid !== undefined) {
    rows.push({
      regime: HTC_REGIME_RANGE.film,
      window: `${HTC_REGIME_RANGE.filmWindow} ${formatHtcTemperature(Tleid, unit)}`,
    });
  }
  return rows;
}
