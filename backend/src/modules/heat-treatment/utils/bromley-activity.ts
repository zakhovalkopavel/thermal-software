import { ZEMAITIS_ACTIVITY } from '../constants/zemaitis-activity.constants';
import { BromleyBCoefficients } from '../types/bromley-b-coefficients.type';
import { ElectrolyteStoichiometry } from '../types/electrolyte-stoichiometry.type';
import { ElectrolyteSalt } from './electrolyte-salt';
import { MeissnerActivity } from './meissner-activity';
import { SolutionDataStore } from './solution-data-store';
import { ZemaitisWaterActivity } from './zemaitis-water-activity';

/**
 * Bromley mean ionic activity and osmotic coefficient for one salt.
 * Equations (4.44) and (5.51). Temperature off 25 °C uses Meissner (4.94).
 */
export class BromleyActivity {
  /** Debye–Hückel A(t) from (8.44), t in °C. */
  static debyeHuckelA(temperatureC: number): number {
    const t = temperatureC;
    const c = ZEMAITIS_ACTIVITY;
    return c.BROMLEY_A0 + c.BROMLEY_A1 * t + c.BROMLEY_A2 * t * t + c.BROMLEY_A3 * t * t * t;
  }

  /**
   * Mean molal activity coefficient γ± at 25 °C from (4.44).
   * `ionicStrength` is I; for a 1–1 salt I = m.
   */
  static meanActivityCoefficient(
    ionicStrength: number,
    coefficients: BromleyBCoefficients,
    stoich: ElectrolyteStoichiometry,
    temperatureC: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
  ): number | undefined {
    if (!(ionicStrength > 0) || !Number.isFinite(coefficients.B)) return undefined;
    const zz = ElectrolyteSalt.ionProduct(stoich);
    if (!(zz > 0)) return undefined;
    const A = BromleyActivity.debyeHuckelA(temperatureC);
    const sqrtI = Math.sqrt(ionicStrength);
    const soft = ZEMAITIS_ACTIVITY.BROMLEY_SOFT_B0
      + ZEMAITIS_ACTIVITY.BROMLEY_SOFT_B1 * coefficients.B;
    const denom = 1 + (ZEMAITIS_ACTIVITY.BROMLEY_SOFT_A * ionicStrength) / zz;
    const log10Gamma = -A * zz * (sqrtI / (1 + sqrtI))
      + soft * zz * (ionicStrength / (denom * denom))
      + coefficients.B * ionicStrength;
    const gamma = 10 ** log10Gamma;
    return Number.isFinite(gamma) && gamma > 0 ? gamma : undefined;
  }

  /**
   * γ± at temperature t (°C). At 25 °C uses (4.44) directly; otherwise
   * converts via reduced Γ and Meissner (4.94).
   */
  static meanActivityCoefficientAtTemperature(
    ionicStrength: number,
    coefficients: BromleyBCoefficients,
    stoich: ElectrolyteStoichiometry,
    temperatureC: number,
  ): number | undefined {
    const gamma25 = BromleyActivity.meanActivityCoefficient(
      ionicStrength,
      coefficients,
      stoich,
      ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
    );
    if (gamma25 === undefined) return undefined;
    if (temperatureC === ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C) return gamma25;
    const zz = ElectrolyteSalt.ionProduct(stoich);
    const gammaReduced25 = gamma25 ** (1 / zz);
    const gammaReducedT = MeissnerActivity.shiftReducedActivity(
      gammaReduced25,
      ionicStrength,
      temperatureC,
    );
    if (gammaReducedT === undefined) return undefined;
    const gamma = gammaReducedT ** zz;
    return Number.isFinite(gamma) && gamma > 0 ? gamma : undefined;
  }

  /** Osmotic coefficient φ from (5.51) at the same B. */
  static osmoticCoefficient(
    ionicStrength: number,
    coefficients: BromleyBCoefficients,
    stoich: ElectrolyteStoichiometry,
    temperatureC: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
  ): number | undefined {
    if (!(ionicStrength > 0) || !Number.isFinite(coefficients.B)) return undefined;
    const zz = ElectrolyteSalt.ionProduct(stoich);
    if (!(zz > 0)) return undefined;
    const A = BromleyActivity.debyeHuckelA(temperatureC);
    const sqrtI = Math.sqrt(ionicStrength);
    const a = ZEMAITIS_ACTIVITY.BROMLEY_SOFT_A / zz;
    const soft = ZEMAITIS_ACTIVITY.BROMLEY_SOFT_B0
      + ZEMAITIS_ACTIVITY.BROMLEY_SOFT_B1 * coefficients.B;
    const dh = (A * zz) / ionicStrength
      * (1 + sqrtI - 1 / (1 + sqrtI) - 2 * Math.log(1 + sqrtI));
    const aI = a * ionicStrength;
    const softTerm = (soft * zz) / a
      * ((1 + 2 * aI) / ((1 + aI) ** 2) - Math.log(1 + aI) / aI);
    const phi = 1 - ZEMAITIS_ACTIVITY.BROMLEY_LOG10_E
      * (dh - softTerm - 0.5 * coefficients.B * ionicStrength);
    return Number.isFinite(phi) ? phi : undefined;
  }

  static waterActivity(
    molality: number,
    coefficients: BromleyBCoefficients,
    stoich: ElectrolyteStoichiometry,
    temperatureC: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
  ): number | undefined {
    const ionicStrength = ElectrolyteSalt.ionicStrength(molality, stoich);
    const phi = BromleyActivity.osmoticCoefficient(
      ionicStrength,
      coefficients,
      stoich,
      temperatureC,
    );
    if (phi === undefined) return undefined;
    return ZemaitisWaterActivity.fromOsmotic(
      phi,
      molality,
      ElectrolyteSalt.nu(stoich),
    );
  }

  /** Evaluate γ± for a stored `bromleyB` row; refuses when max I is unset. */
  static meanActivityForSolute(
    solute: string,
    molality: number,
    temperatureC: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_C,
  ): number | undefined {
    const row = SolutionDataStore.correlation(solute, 'bromleyB');
    if (!row || !SolutionDataStore.hasConcentrationLimit(row)) return undefined;
    const chargeType = SolutionDataStore.chargeType(row);
    if (!chargeType) return undefined;
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    const coefficients = row.coefficients as BromleyBCoefficients;
    const ionicStrength = ElectrolyteSalt.ionicStrength(molality, stoich);
    if (!SolutionDataStore.withinConcentration(row, ionicStrength)) return undefined;
    return BromleyActivity.meanActivityCoefficientAtTemperature(
      ionicStrength,
      coefficients,
      stoich,
      temperatureC,
    );
  }
}
