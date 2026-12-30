import { HTC_BOILING_CURVE } from '../constants/htc-boiling-curve.constants';
import type { HtcCurveCondition } from '../types/htc-curve-condition.type';
import type { HtcDataSet } from '../types/htc-data-set.type';
import { htcSetSubcooling } from './htc-set-subcooling.mapper';
import { htcWallLabel } from './htc-wall-label.mapper';

/** Conditions under which boiling curves of a liquid were measured: known walls first, then most points. */
export function htcTestConditions(sets: HtcDataSet[]): HtcCurveCondition[] {
  const found = new Map<string, HtcCurveCondition>();
  for (const { kind, conditions, points } of sets) {
    const subcooling = htcSetSubcooling(conditions);
    if (kind === HTC_BOILING_CURVE.minimumKind || kind === HTC_BOILING_CURVE.peakKind) continue;
    if (conditions.pressurePa === undefined || subcooling === undefined) continue;
    const oxidized = Boolean(conditions.oxidized);
    const step = HTC_BOILING_CURVE.subcoolingStep_K;
    const key = [
      conditions.pressurePa.toPrecision(HTC_BOILING_CURVE.pressureDigits),
      Math.round(subcooling / step) * step,
      conditions.wall ?? '',
      oxidized,
    ].join('|');
    const known = found.get(key);
    if (known) {
      known.points += points.length;
      continue;
    }
    const bar = Number((conditions.pressurePa / HTC_BOILING_CURVE.pascalPerBar).toPrecision(3));
    const bath = subcooling < HTC_BOILING_CURVE.saturatedBelow_K ? 'boiling bath' : `${Math.round(subcooling)} K below boiling`;
    found.set(key, {
      key,
      label: `${bar} bar, ${bath}, ${htcWallLabel(conditions)}`,
      P_Pa: conditions.pressurePa,
      subcooling_K: subcooling,
      wall: conditions.wall,
      wallCompoundId: conditions.wallCompoundId,
      oxidized,
      ...(conditions.geometry === HTC_BOILING_CURVE.tubeGeometry ? { diameter_m: conditions.diameterM } : {}),
      points: points.length,
    });
  }
  return [...found.values()].sort((a, b) => (
    Number(Boolean(b.wallCompoundId)) - Number(Boolean(a.wallCompoundId)) || b.points - a.points
  ));
}
