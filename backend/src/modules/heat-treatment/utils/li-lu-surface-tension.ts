import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { LiLuElectrolyte } from '../types/li-lu-electrolyte.type';

/**
 * Li & Lu 2001 equations (14), (25), and (29).
 * Surface tension is N/m. Γ∞ is mol/m². Activity and pure-water σ are arguments;
 * the paper's Pitzer parameters are not evaluated here.
 */
export class LiLuSurfaceTension {
  static readonly EQUATIONS = ['14', '25', '29'] as const;

  static single(
    waterSigmaNm: number,
    temperatureK: number,
    electrolyte: LiLuElectrolyte,
  ): number | undefined {
    return LiLuSurfaceTension.model1(waterSigmaNm, temperatureK, [electrolyte]);
  }

  /** Equation (25). Independent Langmuir adsorption per electrolyte. */
  static model1(
    waterSigmaNm: number,
    temperatureK: number,
    electrolytes: ReadonlyArray<LiLuElectrolyte>,
  ): number | undefined {
    if (!(waterSigmaNm > 0) || !(temperatureK > 0) || electrolytes.length === 0) {
      return undefined;
    }
    let sum = 0;
    for (const electrolyte of electrolytes) {
      const term = LiLuSurfaceTension.independentTerm(electrolyte);
      if (term === undefined) return undefined;
      sum += electrolyte.gammaInfinity * term;
    }
    return LiLuSurfaceTension.finish(waterSigmaNm, temperatureK, sum);
  }

  /** Equation (29). Competing adsorption at the interface. */
  static model2(
    waterSigmaNm: number,
    temperatureK: number,
    electrolytes: ReadonlyArray<LiLuElectrolyte>,
  ): number | undefined {
    if (!(waterSigmaNm > 0) || !(temperatureK > 0) || electrolytes.length === 0) {
      return undefined;
    }
    let coverageSum = 0;
    for (const electrolyte of electrolytes) {
      if (!LiLuSurfaceTension.isValidElectrolyte(electrolyte)) return undefined;
      coverageSum += electrolyte.k * electrolyte.activity;
    }
    const denominator = 1 + coverageSum;
    if (!(denominator > 0)) return undefined;
    let sum = 0;
    for (const electrolyte of electrolytes) {
      const fraction = (electrolyte.k * electrolyte.activity) / denominator;
      if (!(fraction < 1)) return undefined;
      const argument = 1 - fraction;
      if (!(argument > 0)) return undefined;
      sum += electrolyte.gammaInfinity * Math.log(argument);
    }
    return LiLuSurfaceTension.finish(waterSigmaNm, temperatureK, sum);
  }

  private static independentTerm(electrolyte: LiLuElectrolyte): number | undefined {
    if (!LiLuSurfaceTension.isValidElectrolyte(electrolyte)) return undefined;
    const denominator = 1 + electrolyte.k * electrolyte.activity;
    if (!(denominator > 0)) return undefined;
    return Math.log(1 / denominator);
  }

  private static isValidElectrolyte(electrolyte: LiLuElectrolyte): boolean {
    return Number.isFinite(electrolyte.gammaInfinity)
      && Number.isFinite(electrolyte.k)
      && electrolyte.k >= 0
      && Number.isFinite(electrolyte.activity)
      && electrolyte.activity >= 0;
  }

  private static finish(
    waterSigmaNm: number,
    temperatureK: number,
    gammaLogSum: number,
  ): number | undefined {
    const value = waterSigmaNm
      + PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * temperatureK * gammaLogSum;
    if (!Number.isFinite(value) || value <= 0) return undefined;
    return value;
  }
}
