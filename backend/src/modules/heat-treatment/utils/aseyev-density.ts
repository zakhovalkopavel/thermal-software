import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { SolutionDataTableGroup } from '../types/solution-data-table-group.type';
import { AseyevWater } from './aseyev-water';

/**
 * Aseyev Methods equation (1.1).
 * ρ = ρ₀ + Σ cᵢ (A₁ᵢ + A₂ᵢ t + A₃ᵢ cᵢ), c in mass %, t in °C.
 */
export class AseyevDensity {
  static solution(
    massFraction: number,
    temperatureC: number,
    group: SolutionDataTableGroup,
    waterDensityKgM3?: number,
  ): number | undefined {
    const a0 = group.coefficients?.a0;
    const a1 = group.coefficients?.a1;
    const a2 = group.coefficients?.a2;
    if (typeof a0 !== 'number' || typeof a1 !== 'number' || typeof a2 !== 'number') {
      return undefined;
    }
    const water = waterDensityKgM3 ?? AseyevWater.density(temperatureC);
    if (water === undefined) return undefined;
    const c = massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE;
    const value = water + c * (a0 + a1 * temperatureC + a2 * c);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
}
