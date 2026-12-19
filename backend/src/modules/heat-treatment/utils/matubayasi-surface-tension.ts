import { SolutionDataModel } from '../types/solution-data-model.type';
import { SolutionDataTableGroup } from '../types/solution-data-table-group.type';
import { AseyevSurfaceTension } from './aseyev-surface-tension';

/**
 * Matubayasi appendix A.41: γ = γ_w + (dγ/dm) · m.
 * dγ/dm is interpolated on the stored Celsius grid; γ_w uses the model constants.
 */
export class MatubayasiSurfaceTension {
  static solution(
    molality: number,
    temperatureK: number,
    group: SolutionDataTableGroup,
    model: SolutionDataModel,
  ): number | undefined {
    if (!(molality >= 0) || !(temperatureK > 0)) return undefined;
    const slope = MatubayasiSurfaceTension.slope(group, temperatureK);
    if (slope === undefined) return undefined;
    const water = MatubayasiSurfaceTension.water(temperatureK, model);
    if (water === undefined) return undefined;
    const value = water + slope * molality;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  private static water(
    temperatureK: number,
    model: SolutionDataModel,
  ): number | undefined {
    const { B, b, mu, Tc } = model.constants ?? {};
    if (
      typeof B !== 'number' || typeof b !== 'number'
      || typeof mu !== 'number' || typeof Tc !== 'number'
    ) {
      return undefined;
    }
    return AseyevSurfaceTension.water(temperatureK, {
      B,
      b,
      mu,
      criticalTemperatureK: Tc,
    });
  }

  private static slope(
    group: SolutionDataTableGroup,
    temperatureK: number,
  ): number | undefined {
    const celsius = group.celsius;
    const slopes = group.coefficients?.dGammaDm;
    if (!Array.isArray(celsius) || !Array.isArray(slopes) || celsius.length !== slopes.length) {
      return undefined;
    }
    if (celsius.length === 0) return undefined;
    const temperatureC = temperatureK - 273.15;
    if (temperatureC <= celsius[0]) return typeof slopes[0] === 'number' ? slopes[0] : undefined;
    const last = celsius.length - 1;
    if (temperatureC >= celsius[last]) {
      return typeof slopes[last] === 'number' ? slopes[last] : undefined;
    }
    for (let i = 0; i < last; i += 1) {
      const t0 = celsius[i];
      const t1 = celsius[i + 1];
      const s0 = slopes[i];
      const s1 = slopes[i + 1];
      if (
        typeof t0 !== 'number' || typeof t1 !== 'number'
        || typeof s0 !== 'number' || typeof s1 !== 'number'
      ) {
        return undefined;
      }
      if (temperatureC >= t0 && temperatureC <= t1) {
        const weight = (temperatureC - t0) / (t1 - t0);
        return s0 + weight * (s1 - s0);
      }
    }
    return undefined;
  }
}
