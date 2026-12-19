import { ZEMAITIS_ACTIVITY } from '../constants/zemaitis-activity.constants';
import { ElectrolyteStoichiometry } from '../types/electrolyte-stoichiometry.type';
import { MeissnerQCoefficients } from '../types/meissner-q-coefficients.type';
import { ElectrolyteSalt } from './electrolyte-salt';
import { SolutionDataStore } from './solution-data-store';

/**
 * Meissner reduced activity Γ° and mean γ± for one salt.
 * Equations (4.46)–(4.46c). Temperature via q(t) (4.96) or Γ shift (4.94).
 * Water activity from the Gibbs–Duhem integral is refused (no closed form).
 */
export class MeissnerActivity {
  /** q(t) from (4.96), t in °C. */
  static qAtTemperature(q25: number, temperatureC: number, zz: number): number {
    if (!(zz > 0)) return q25;
    const slope = ZEMAITIS_ACTIVITY.MEISSNER_Q_T_SLOPE;
    return q25 * (1 - (slope * (temperatureC - ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C)) / zz);
  }

  /** Reduced activity Γ° at ionic strength I from (4.46). */
  static reducedActivity(
    ionicStrength: number,
    q: number,
  ): number | undefined {
    if (!(ionicStrength > 0) || !Number.isFinite(q)) return undefined;
    const c = ZEMAITIS_ACTIVITY;
    const B = c.MEISSNER_B0 - c.MEISSNER_B1 * q;
    const C = 1 + c.MEISSNER_C0 * q * Math.exp(-c.MEISSNER_C_EXP * ionicStrength ** 3);
    const sqrtI = Math.sqrt(ionicStrength);
    const log10GammaStar = -c.MEISSNER_DH * (sqrtI / (1 + C * sqrtI));
    const gammaStar = 10 ** log10GammaStar;
    const factor = 1 + B * (1 + c.MEISSNER_I_SCALE * ionicStrength) ** q - B;
    const gammaReduced = factor * gammaStar;
    return Number.isFinite(gammaReduced) && gammaReduced > 0 ? gammaReduced : undefined;
  }

  /** γ± = (Γ°) ^ |z₊ z₋|. */
  static meanActivityCoefficient(
    ionicStrength: number,
    coefficients: MeissnerQCoefficients,
    stoich: ElectrolyteStoichiometry,
    temperatureC: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
  ): number | undefined {
    const zz = ElectrolyteSalt.ionProduct(stoich);
    if (!(zz > 0)) return undefined;
    const q = MeissnerActivity.qAtTemperature(coefficients.q, temperatureC, zz);
    const gammaReduced = MeissnerActivity.reducedActivity(ionicStrength, q);
    if (gammaReduced === undefined) return undefined;
    const gamma = gammaReduced ** zz;
    return Number.isFinite(gamma) && gamma > 0 ? gamma : undefined;
  }

  /**
   * Γ(t) from Γ(25 °C) via (4.94) and (4.94a).
   * Used by Bromley’s temperature step.
   */
  static shiftReducedActivity(
    gammaReduced25: number,
    ionicStrength: number,
    temperatureC: number,
  ): number | undefined {
    if (!(gammaReduced25 > 0) || !(ionicStrength > 0)) return undefined;
    const c = ZEMAITIS_ACTIVITY;
    const sqrtI = Math.sqrt(ionicStrength);
    const log10Ref = -c.MEISSNER_REF_A * (sqrtI / (1 + sqrtI))
      + c.MEISSNER_REF_B * ionicStrength ** c.MEISSNER_REF_I_EXP;
    const log10Gamma25 = Math.log10(gammaReduced25);
    const log10GammaT = (c.MEISSNER_GAMMA_T_A - c.MEISSNER_GAMMA_T_B * temperatureC)
        * log10Gamma25
      - (c.MEISSNER_GAMMA_T_C - c.MEISSNER_GAMMA_T_B * temperatureC) * log10Ref;
    const gammaT = 10 ** log10GammaT;
    return Number.isFinite(gammaT) && gammaT > 0 ? gammaT : undefined;
  }

  /**
   * Evaluate γ± for a stored `meissnerQ` row.
   * Refused while `concentrationMax` is 0 (letter key only, no molality bound).
   */
  static meanActivityForSolute(
    solute: string,
    molality: number,
    temperatureC: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
  ): number | undefined {
    const row = SolutionDataStore.correlation(solute, 'meissnerQ');
    if (!row || !SolutionDataStore.hasConcentrationLimit(row)) return undefined;
    if (!SolutionDataStore.withinConcentration(row, molality)) return undefined;
    const chargeType = SolutionDataStore.chargeType(row);
    if (!chargeType) return undefined;
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    const coefficients = row.coefficients as MeissnerQCoefficients;
    const ionicStrength = ElectrolyteSalt.ionicStrength(molality, stoich);
    return MeissnerActivity.meanActivityCoefficient(
      ionicStrength,
      coefficients,
      stoich,
      temperatureC,
    );
  }
}
