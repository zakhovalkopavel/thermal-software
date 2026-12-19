import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { SolutionDataTableGroup } from '../types/solution-data-table-group.type';
import { AseyevWater } from './aseyev-water';

/**
 * Aseyev Methods equation (6.10).
 * η = η₀ exp(Σ cᵢ (A₀ᵢ + A₁ᵢ t + A₂ᵢ cᵢ + A₃ᵢ t²)), result Pa·s.
 */
export class AseyevViscosity {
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
    const water = AseyevWater.viscosity(temperatureC);
    if (water === undefined) return undefined;
    const c = massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE;
    const exponent = c * (a0 + a1 * temperatureC + a2 * c + a3 * temperatureC ** 2);
    const value = water * Math.exp(exponent);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
}
