import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { SolutionDataTableGroup } from '../types/solution-data-table-group.type';
import { AseyevWater } from './aseyev-water';

/**
 * Aseyev Methods equation (4.1) for a binary solution (tilde c = c).
 * Result J/(kg·K).
 */
export class AseyevHeatCapacity {
  static solution(
    massFraction: number,
    temperatureC: number,
    group: SolutionDataTableGroup,
  ): number | undefined {
    const a0 = group.coefficients?.a0;
    const a1 = group.coefficients?.a1;
    const a2 = group.coefficients?.a2;
    const a3 = group.coefficients?.a3;
    if (
      typeof a0 !== 'number' || typeof a1 !== 'number'
      || typeof a2 !== 'number' || typeof a3 !== 'number'
    ) {
      return undefined;
    }
    const water = AseyevWater.heatCapacity(temperatureC);
    if (water === undefined) return undefined;
    const c = massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE;
    const value = water + (a0 + a1 * c + a2 * temperatureC + a3 * temperatureC ** 2) * c;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
}
