import { HTC_BOILING_CURVE } from '../constants/htc-boiling-curve.constants';
import type { HtcCurveCondition } from '../types/htc-curve-condition.type';
import type { HtcDataSet } from '../types/htc-data-set.type';
import type { HtcMeasuredGroup } from '../types/htc-measured-group.type';
import { htcCitation } from './htc-citation.mapper';
import { htcSetSubcooling } from './htc-set-subcooling.mapper';
import { htcWallLabel } from './htc-wall-label.mapper';

type Target = Pick<HtcCurveCondition, 'P_Pa' | 'subcooling_K' | 'wall' | 'wallCompoundId' | 'oxidized'>;

/** Measured points at the pressure and bath of the curve, one group per source and surface. */
export function htcMeasuredGroups(sets: HtcDataSet[], target: Target): HtcMeasuredGroup[] {
  const groups = new Map<string, HtcMeasuredGroup>();
  for (const set of sets) {
    const { conditions } = set;
    const points = set.points.flatMap((point) => {
      const pressure = point.pressurePa ?? conditions.pressurePa;
      const subcooling = point.bulkSubcoolingK ?? htcSetSubcooling(conditions);
      const { wallSuperheatK: deltaT_K, heatFlux_W_m2: q_W_m2, alpha_W_m2K: h_W_m2K } = point;
      if (pressure === undefined || subcooling === undefined || point.velocity_m_s) return [];
      if (deltaT_K === undefined || q_W_m2 === undefined || h_W_m2K === undefined) return [];
      const near = Math.abs(pressure / target.P_Pa - 1) <= HTC_BOILING_CURVE.pressureTolerance
        && Math.abs(subcooling - target.subcooling_K) <= HTC_BOILING_CURVE.subcoolingTolerance_K;
      return near ? [{ deltaT_K, q_W_m2, h_W_m2K }] : [];
    });
    if (points.length === 0) continue;
    const details = [
      htcWallLabel(conditions),
      conditions.surfaceFinish,
      set.kind === HTC_BOILING_CURVE.minimumKind ? 'film minimum' : undefined,
    ].filter(Boolean).join(', ');
    const name = `${htcCitation(set.ref)}: ${details}`;
    const group = groups.get(name) ?? { name, sameWall: isSameWall(conditions, target), points: [] };
    group.points.push(...points);
    groups.set(name, group);
  }
  return [...groups.values()].sort((a, b) => Number(b.sameWall) - Number(a.sameWall));
}

function isSameWall(conditions: HtcDataSet['conditions'], target: Target): boolean {
  if (Boolean(conditions.oxidized) !== target.oxidized) return false;
  return conditions.wallCompoundId !== undefined || target.wallCompoundId !== undefined
    ? conditions.wallCompoundId === target.wallCompoundId
    : conditions.wall === target.wall;
}
