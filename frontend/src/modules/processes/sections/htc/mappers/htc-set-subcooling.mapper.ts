import type { HtcDataConditions } from '../types/htc-data-conditions.type';

/** Bath temperature below saturation, or undefined when the source does not give it. */
export function htcSetSubcooling(conditions: HtcDataConditions): number | undefined {
  if (conditions.bulkSubcoolingK !== undefined) return conditions.bulkSubcoolingK;
  if (conditions.saturationK === undefined || conditions.bathTemperatureK === undefined) return undefined;
  return conditions.saturationK - conditions.bathTemperatureK;
}
