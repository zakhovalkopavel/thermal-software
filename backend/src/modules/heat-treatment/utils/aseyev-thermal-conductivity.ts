import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { SolutionDataTableGroup } from '../types/solution-data-table-group.type';
import { AseyevWater } from './aseyev-water';

/**
 * Aseyev Methods equation (5.1).
 * λ = λ₀ (1 + Σ βᵢ cᵢ), c in mass %.
 */
export class AseyevThermalConductivity {
  static solution(
    massFraction: number,
    temperatureC: number,
    group: SolutionDataTableGroup,
  ): number | undefined {
    const beta = group.coefficients?.b;
    if (typeof beta !== 'number') return undefined;
    const water = AseyevWater.thermalConductivity(temperatureC);
    if (water === undefined) return undefined;
    const c = massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE;
    const value = water * (1 + beta * c);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
}
