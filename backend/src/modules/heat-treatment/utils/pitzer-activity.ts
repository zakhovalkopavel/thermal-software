import { ZEMAITIS_ACTIVITY } from '../constants/zemaitis-activity.constants';
import { ElectrolyteStoichiometry } from '../types/electrolyte-stoichiometry.type';
import { PitzerBetaCoefficients } from '../types/pitzer-beta-coefficients.type';
import { PitzerBetaDerivativeCoefficients } from '../types/pitzer-beta-derivative-coefficients.type';
import { ElectrolyteSalt } from './electrolyte-salt';
import { SolutionDataStore } from './solution-data-store';
import { ZemaitisWaterActivity } from './zemaitis-water-activity';

/**
 * Pitzer mean ionic activity and osmotic coefficient for one salt.
 * Activity uses (4.67)/(4.62)/(4.63)/(4.65). Osmotic uses the 1–1 form of (5.53).
 * A_φ is a caller input (dielectric form needs solvent D and d₀).
 */
export class PitzerActivity {
  static alphas(chargeType: string): { alpha1: number; alpha2: number } {
    if (chargeType.trim() === '2-2') {
      return {
        alpha1: ZEMAITIS_ACTIVITY.PITZER_ALPHA1_2_2,
        alpha2: ZEMAITIS_ACTIVITY.PITZER_ALPHA2_2_2,
      };
    }
    return { alpha1: ZEMAITIS_ACTIVITY.PITZER_ALPHA, alpha2: 0 };
  }

  /**
   * Shift β and C^φ with Appendix 4.5 slopes.
   * `printedTimes10To` undoes the column-header powers of ten.
   */
  static coefficientsAtTemperature(
    at25: PitzerBetaCoefficients,
    derivatives: PitzerBetaDerivativeCoefficients,
    printedTimes10To: number[],
    temperatureK: number,
  ): PitzerBetaCoefficients | undefined {
    if (printedTimes10To.length < 3) return undefined;
    const dT = temperatureK - ZEMAITIS_ACTIVITY.REF_TEMPERATURE_K;
    const scale0 = 10 ** -printedTimes10To[0];
    const scale1 = 10 ** -printedTimes10To[1];
    const scaleC = 10 ** -printedTimes10To[2];
    const beta2 = at25.beta2 !== undefined && derivatives.dBeta2dT !== undefined
        && printedTimes10To.length >= 4
      ? at25.beta2 + derivatives.dBeta2dT * (10 ** -printedTimes10To[3]) * dT
      : at25.beta2;
    return {
      beta0: at25.beta0 + derivatives.dBeta0dT * scale0 * dT,
      beta1: at25.beta1 + derivatives.dBeta1dT * scale1 * dT,
      beta2,
      cPhi: at25.cPhi + derivatives.dCPhidT * scaleC * dT,
      sigma: at25.sigma,
    };
  }

  static meanActivityCoefficient(
    molality: number,
    coefficients: PitzerBetaCoefficients,
    stoich: ElectrolyteStoichiometry,
    aPhi: number,
    chargeType: string = '1-1',
  ): number | undefined {
    if (!(molality > 0) || !(aPhi > 0)) return undefined;
    const ionicStrength = ElectrolyteSalt.ionicStrength(molality, stoich);
    const zz = ElectrolyteSalt.ionProduct(stoich);
    const { alpha1, alpha2 } = PitzerActivity.alphas(chargeType);
    const fGamma = PitzerActivity.fGamma(ionicStrength, aPhi);
    const bGamma = PitzerActivity.bGamma(ionicStrength, coefficients, alpha1, alpha2);
    const cGamma = 1.5 * coefficients.cPhi;
    const lnGamma = zz * fGamma + molality * bGamma + molality * molality * cGamma;
    const gamma = Math.exp(lnGamma);
    return Number.isFinite(gamma) && gamma > 0 ? gamma : undefined;
  }

  /**
   * Osmotic coefficient for a 1–1 salt (factor 2 ν₊ ν₋ / ν = 1).
   * Higher charge types wait on the scaled-column check in PITZER.md.
   */
  static osmoticCoefficient(
    molality: number,
    coefficients: PitzerBetaCoefficients,
    stoich: ElectrolyteStoichiometry,
    aPhi: number,
    chargeType: string = '1-1',
  ): number | undefined {
    if (!(molality > 0) || !(aPhi > 0)) return undefined;
    if (chargeType.trim() !== '1-1') return undefined;
    const ionicStrength = ElectrolyteSalt.ionicStrength(molality, stoich);
    const zz = ElectrolyteSalt.ionProduct(stoich);
    const { alpha1, alpha2 } = PitzerActivity.alphas(chargeType);
    const sqrtI = Math.sqrt(ionicStrength);
    const fPhi = -aPhi * (sqrtI / (1 + ZEMAITIS_ACTIVITY.PITZER_B * sqrtI));
    const bPhi = coefficients.beta0
      + coefficients.beta1 * Math.exp(-alpha1 * sqrtI)
      + (coefficients.beta2 !== undefined && alpha2 > 0
        ? coefficients.beta2 * Math.exp(-alpha2 * sqrtI)
        : 0);
    const phi = 1 + zz * fPhi + molality * bPhi + molality * molality * coefficients.cPhi;
    return Number.isFinite(phi) ? phi : undefined;
  }

  static waterActivity(
    molality: number,
    coefficients: PitzerBetaCoefficients,
    stoich: ElectrolyteStoichiometry,
    aPhi: number,
    chargeType: string = '1-1',
  ): number | undefined {
    const phi = PitzerActivity.osmoticCoefficient(
      molality,
      coefficients,
      stoich,
      aPhi,
      chargeType,
    );
    if (phi === undefined) return undefined;
    return ZemaitisWaterActivity.fromOsmotic(
      phi,
      molality,
      ElectrolyteSalt.nu(stoich),
    );
  }

  static meanActivityForSolute(
    solute: string,
    molality: number,
    aPhi: number,
    temperatureK: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_K,
  ): number | undefined {
    const row = SolutionDataStore.correlation(solute, 'pitzerBeta');
    if (!row || !SolutionDataStore.withinConcentration(row, molality)) return undefined;
    const chargeType = SolutionDataStore.chargeType(row) ?? '1-1';
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    let coefficients = row.coefficients as PitzerBetaCoefficients;
    if (temperatureK !== ZEMAITIS_ACTIVITY.REF_TEMPERATURE_K) {
      const shifted = PitzerActivity.shiftFromStore(solute, coefficients, temperatureK);
      if (!shifted) return undefined;
      coefficients = shifted;
    }
    return PitzerActivity.meanActivityCoefficient(
      molality,
      coefficients,
      stoich,
      aPhi,
      chargeType,
    );
  }

  private static shiftFromStore(
    solute: string,
    at25: PitzerBetaCoefficients,
    temperatureK: number,
  ): PitzerBetaCoefficients | undefined {
    const derivRow = SolutionDataStore.correlation(solute, 'pitzerBetaDerivative');
    if (!derivRow || !SolutionDataStore.hasConcentrationLimit(derivRow)) return undefined;
    const powers = derivRow.auxiliaries?.printedTimes10To;
    if (!Array.isArray(powers) || powers.some((p) => typeof p !== 'number')) return undefined;
    return PitzerActivity.coefficientsAtTemperature(
      at25,
      derivRow.coefficients as PitzerBetaDerivativeCoefficients,
      powers as number[],
      temperatureK,
    );
  }

  private static fGamma(ionicStrength: number, aPhi: number): number {
    const b = ZEMAITIS_ACTIVITY.PITZER_B;
    const sqrtI = Math.sqrt(ionicStrength);
    return -aPhi * (sqrtI / (1 + b * sqrtI) + (2 / b) * Math.log(1 + b * sqrtI));
  }

  private static bGamma(
    ionicStrength: number,
    coefficients: PitzerBetaCoefficients,
    alpha1: number,
    alpha2: number,
  ): number {
    const sqrtI = Math.sqrt(ionicStrength);
    let value = 2 * coefficients.beta0
      + PitzerActivity.beta1Term(coefficients.beta1, alpha1, ionicStrength, sqrtI);
    if (coefficients.beta2 !== undefined && alpha2 > 0) {
      value += PitzerActivity.beta1Term(coefficients.beta2, alpha2, ionicStrength, sqrtI);
    }
    return value;
  }

  private static beta1Term(
    beta: number,
    alpha: number,
    ionicStrength: number,
    sqrtI: number,
  ): number {
    const a2I = alpha * alpha * ionicStrength;
    const brace = 1 - (1 + alpha * sqrtI - 0.5 * a2I) * Math.exp(-alpha * sqrtI);
    return (2 * beta / a2I) * brace;
  }
}
