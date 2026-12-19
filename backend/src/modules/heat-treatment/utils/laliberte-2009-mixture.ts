import { LALIBERTE_2009_WATER } from '../constants/laliberte-2009-water.constants';
import { Laliberte2009MixtureComponent } from '../types/laliberte-2009-mixture-component.type';
import { Laliberte2009 } from './laliberte-2009';

/**
 * Laliberté 2009 mixture rules. Each apparent property is evaluated at the
 * total solute mass fraction \(w = \sum_i w_i\).
 */
export class Laliberte2009Mixture {
  static density(
    components: ReadonlyArray<Laliberte2009MixtureComponent>,
    temperatureC: number,
  ): number | undefined {
    const total = Laliberte2009Mixture.totalMassFraction(components);
    const water = Laliberte2009.waterDensity(temperatureC);
    if (total === undefined || water === undefined) return undefined;
    let volume = (1 - total) / water;
    for (const component of components) {
      const apparent = Laliberte2009.apparentDensity(total, temperatureC, component.block);
      if (apparent === undefined) return undefined;
      volume += component.massFraction / apparent;
    }
    const value = 1 / volume;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Result Pa·s (workbook mPa·s converted). */
  static viscosity(
    components: ReadonlyArray<Laliberte2009MixtureComponent>,
    temperatureC: number,
  ): number | undefined {
    const total = Laliberte2009Mixture.totalMassFraction(components);
    const water = Laliberte2009.waterViscosity(temperatureC);
    if (total === undefined || water === undefined) return undefined;
    let mPaS = water ** (1 - total);
    for (const component of components) {
      const apparent = Laliberte2009.apparentViscosity(total, temperatureC, component.block);
      if (apparent === undefined) return undefined;
      mPaS *= apparent ** component.massFraction;
    }
    const value = mPaS * LALIBERTE_2009_WATER.VISCOSITY_TO_SI;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /** Result J/(kg·K) (workbook kJ converted). */
  static heatCapacity(
    components: ReadonlyArray<Laliberte2009MixtureComponent>,
    temperatureC: number,
  ): number | undefined {
    const total = Laliberte2009Mixture.totalMassFraction(components);
    const water = Laliberte2009.waterHeatCapacity(temperatureC);
    if (total === undefined || water === undefined) return undefined;
    let kj = water * (1 - total);
    for (const component of components) {
      const apparent = Laliberte2009.apparentHeatCapacity(total, temperatureC, component.block);
      if (apparent === undefined) return undefined;
      kj += apparent * component.massFraction;
    }
    const value = kj * LALIBERTE_2009_WATER.HEAT_CAPACITY_TO_SI;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  private static totalMassFraction(
    components: ReadonlyArray<Laliberte2009MixtureComponent>,
  ): number | undefined {
    if (components.length === 0) return undefined;
    let total = 0;
    for (const component of components) {
      if (!(component.massFraction > 0)) return undefined;
      total += component.massFraction;
    }
    return total < 1 ? total : undefined;
  }
}
