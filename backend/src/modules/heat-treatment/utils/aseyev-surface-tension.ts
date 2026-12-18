/**
 * Aseyev equations (5.4) and (5.5).
 * σ = σ_w + factor (1 − a_w)
 * σ_w = B τ^μ (1 + b τ), τ = (T_c − T) / T_c
 * Coefficients come from the caller. A temperature outside (0, T_c) is refused.
 */
export class AseyevSurfaceTension {
  static readonly EQUATIONS = ['5.4', '5.5'] as const;

  static water(
    temperatureK: number,
    water: { B: number; b: number; mu: number; criticalTemperatureK: number },
  ): number | undefined {
    const criticalTemperatureK = water.criticalTemperatureK;
    if (!(temperatureK > 0) || !(temperatureK < criticalTemperatureK)) return undefined;
    if (!(water.B > 0) || !Number.isFinite(water.mu) || !Number.isFinite(water.b)) return undefined;
    const tau = (criticalTemperatureK - temperatureK) / criticalTemperatureK;
    const value = water.B * tau ** water.mu * (1 + water.b * tau);
    if (!Number.isFinite(value) || value <= 0) return undefined;
    return value;
  }

  static solution(waterSigma: number, waterActivity: number, factor: number): number | undefined {
    if (!(waterSigma > 0) || waterActivity < 0 || waterActivity > 1 || !Number.isFinite(factor)) {
      return undefined;
    }
    const value = waterSigma + factor * (1 - waterActivity);
    if (!Number.isFinite(value) || value <= 0) return undefined;
    return value;
  }
}
