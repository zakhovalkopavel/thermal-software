import { ASEYEV_WATER } from '../constants/aseyev-water.constants';

/**
 * Pure-water auxiliaries used by Aseyev Methods solution equations.
 */
export class AseyevWater {
  /** Eq (1.2), 0–150 °C. Result kg/m³. */
  static density(temperatureC: number): number | undefined {
    if (temperatureC < 0 || temperatureC > ASEYEV_WATER.densityLow.maxC) return undefined;
    const tStar = 0.01 * temperatureC;
    const { intercept, R, exponents } = ASEYEV_WATER.densityLow;
    let value = intercept;
    for (let i = 0; i < R.length; i += 1) {
      value += R[i] * tStar ** exponents[i];
    }
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Eq (5.2), 0–135 °C. Result W/(m·K). */
  static thermalConductivity(temperatureC: number): number | undefined {
    if (temperatureC < 0 || temperatureC > ASEYEV_WATER.conductivityLow.maxC) return undefined;
    const tStar = 0.01 * temperatureC;
    const { L0, L1, L2, L3, L4 } = ASEYEV_WATER.conductivityLow;
    const milli = L0 + L1 * tStar + L2 * tStar ** 1.5 + L3 * tStar ** 2.5 + L4 * tStar ** 3;
    const value = 1e-3 * milli;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Eq (6.3). Printed μPa·s → Pa·s. */
  static viscosity(temperatureC: number): number | undefined {
    if (!(temperatureC > 0) || temperatureC > 200) return undefined;
    const { S0, S1, S2, S3, S4, S5, S6 } = ASEYEV_WATER.viscosity;
    const micro = S0
      + S1 * temperatureC
      + S2 / temperatureC
      + S3 * Math.exp(-0.1 * temperatureC)
      + S4 / temperatureC ** 2
      + S5 * Math.sqrt(temperatureC)
      + S6 * Math.log(temperatureC);
    const value = micro * ASEYEV_WATER.VISCOSITY_TO_SI;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Eq (4.2), 0–40 °C, returned as J/(kg·K). */
  static heatCapacity(temperatureC: number): number | undefined {
    if (temperatureC < 0 || temperatureC >= ASEYEV_WATER.heatCapacityLow.maxC) return undefined;
    const tStar = 0.01 * temperatureC;
    const { a0, a1, a2, a3 } = ASEYEV_WATER.heatCapacityLow;
    const kj = a0 + a1 * tStar ** 0.5 + a2 * tStar ** 1.5 + a3 * tStar ** 2;
    const value = kj * ASEYEV_WATER.HEAT_CAPACITY_KJ_TO_J;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
}
