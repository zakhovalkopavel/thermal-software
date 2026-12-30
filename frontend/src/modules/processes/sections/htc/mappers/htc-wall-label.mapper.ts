import type { HtcDataConditions } from '../types/htc-data-conditions.type';

/** Wall of a measurement in words. */
export function htcWallLabel(conditions: Pick<HtcDataConditions, 'wall' | 'oxidized'>): string {
  const wall = conditions.wall ?? 'wall not stated';
  return conditions.oxidized ? `${wall}, oxidized` : wall;
}
