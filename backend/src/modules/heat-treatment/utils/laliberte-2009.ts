import { LALIBERTE_2009_WATER } from '../constants/laliberte-2009-water.constants';
import { LALIBERTE_2009_WATER_HEAT_CAPACITY } from '../data/laliberte-2009-water-heat-capacity.data';
import { SolutionDataSoluteBlock } from '../types/solution-data-solute-block.type';

/**
 * Laliberté 2009 workbook density, viscosity, and heat capacity.
 * Pure-water factors come from constants/data, not `solution/laliberte2009/`.
 */
export class Laliberte2009 {
  static density(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): number | undefined {
    const apparent = Laliberte2009.apparentDensity(massFraction, temperatureC, block);
    const water = Laliberte2009.waterDensity(temperatureC);
    if (apparent === undefined || water === undefined) return undefined;
    const w = massFraction;
    const value = 1 / ((1 - w) / water + w / apparent);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Result Pa·s (workbook mPa·s converted). */
  static viscosity(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): number | undefined {
    const apparent = Laliberte2009.apparentViscosity(massFraction, temperatureC, block);
    const water = Laliberte2009.waterViscosity(temperatureC);
    if (apparent === undefined || water === undefined) return undefined;
    const w = massFraction;
    const mPaS = water ** (1 - w) * apparent ** w;
    const value = mPaS * LALIBERTE_2009_WATER.VISCOSITY_TO_SI;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Result J/(kg·K) (workbook kJ converted). */
  static heatCapacity(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): number | undefined {
    const apparent = Laliberte2009.apparentHeatCapacity(massFraction, temperatureC, block);
    const water = Laliberte2009.waterHeatCapacity(temperatureC);
    if (apparent === undefined || water === undefined) return undefined;
    const w = massFraction;
    const kj = water * (1 - w) + apparent * w;
    const value = kj * LALIBERTE_2009_WATER.HEAT_CAPACITY_TO_SI;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Apparent density ρ_app [kg/m³] at the given mass fraction. */
  static apparentDensity(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): number | undefined {
    const coeffs = Laliberte2009.numbers(block.coefficients, ['c0', 'c1', 'c2', 'c3', 'c4']);
    if (!coeffs || !Laliberte2009.inRange(massFraction, temperatureC, block)) return undefined;
    const [c0, c1, c2, c3, c4] = coeffs;
    const w = massFraction;
    const apparent = ((c0 * w + c1) / (w + c2 + c3 * temperatureC))
      * Math.exp(LALIBERTE_2009_WATER.EXPONENT_SCALE * (temperatureC + c4) ** 2);
    return apparent > 0 && Number.isFinite(apparent) ? apparent : undefined;
  }

  /** Apparent viscosity η_app [mPa·s] at the given mass fraction. */
  static apparentViscosity(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): number | undefined {
    const coeffs = Laliberte2009.numbers(block.coefficients, ['v1', 'v2', 'v3', 'v4', 'v5', 'v6']);
    if (!coeffs || !Laliberte2009.inRange(massFraction, temperatureC, block)) return undefined;
    const [v1, v2, v3, v4, v5, v6] = coeffs;
    const w = massFraction;
    const apparent = Math.exp((v1 * w ** v2 + v3) / (v4 * temperatureC + 1))
      / (v5 * w ** v6 + 1);
    return apparent > 0 && Number.isFinite(apparent) ? apparent : undefined;
  }

  /** Apparent heat capacity c_p,app [kJ/(kg·K)] at the given mass fraction. */
  static apparentHeatCapacity(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): number | undefined {
    const coeffs = Laliberte2009.numbers(block.coefficients, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']);
    if (!coeffs || !Laliberte2009.inRange(massFraction, temperatureC, block)) return undefined;
    const [a1, a2, a3, a4, a5, a6] = coeffs;
    const w = massFraction;
    const apparent = a1 * Math.exp(
      a2 * temperatureC
      + a3 * Math.exp(LALIBERTE_2009_WATER.CP_EXP_SCALE * temperatureC)
      + a4 * w,
    ) + a5 * w ** a6;
    return Number.isFinite(apparent) ? apparent : undefined;
  }

  static waterDensity(temperatureC: number): number | undefined {
    const { b0, b1, b2, b3, b4, b5, d1 } = LALIBERTE_2009_WATER.density;
    const t = temperatureC;
    const numerator = ((((b5 * t + b4) * t + b3) * t + b2) * t + b1) * t + b0;
    const value = numerator / (1 + d1 * t);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  static waterViscosity(temperatureC: number): number | undefined {
    const { n0, n1, n2, n3 } = LALIBERTE_2009_WATER.viscosity;
    const t = temperatureC;
    const value = (t + n0) / ((n2 * t + n1) * t + n3);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Workbook kJ/(kg·K) via Bevington three-point quadratic. */
  static waterHeatCapacity(temperatureC: number): number | undefined {
    const rows = LALIBERTE_2009_WATER_HEAT_CAPACITY;
    if (rows.length < 3) return undefined;
    const first = rows[0].temperatureC;
    const step = rows[1].temperatureC - first;
    if (!(step > 0)) return undefined;
    if (temperatureC < first || temperatureC > rows[rows.length - 1].temperatureC) {
      return undefined;
    }
    let index = Math.floor((temperatureC - first) / step);
    if (index > rows.length - 3) index = rows.length - 3;
    if (index < 0) index = 0;
    const t1 = rows[index].temperatureC;
    const c1 = rows[index].heatCapacityKjKgK;
    const c2 = rows[index + 1].heatCapacityKjKgK;
    const c3 = rows[index + 2].heatCapacityKjKgK;
    if (temperatureC === t1) return c1;
    const delta = (temperatureC - t1) / step;
    const quad = 0.5 * c3 - c2 + 0.5 * c1;
    return c1 + (c2 - c1 - quad) * delta + quad * delta ** 2;
  }

  private static inRange(
    massFraction: number,
    temperatureC: number,
    block: SolutionDataSoluteBlock,
  ): boolean {
    const range = block.validRange;
    if (!range) return massFraction >= 0 && massFraction < 1;
    const tMin = range.temperatureMinC;
    const tMax = range.temperatureMaxC;
    const wMin = range.massFractionMin ?? 0;
    const wMax = range.massFractionMax;
    if (typeof tMin === 'number' && temperatureC < tMin) return false;
    if (typeof tMax === 'number' && temperatureC > tMax) return false;
    if (massFraction < wMin) return false;
    if (typeof wMax === 'number' && massFraction > wMax) return false;
    return true;
  }

  private static numbers(
    coefficients: Record<string, number | number[]> | undefined,
    keys: string[],
  ): number[] | undefined {
    if (!coefficients) return undefined;
    const values: number[] = [];
    for (const key of keys) {
      const value = coefficients[key];
      if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
      values.push(value);
    }
    return values;
  }
}
