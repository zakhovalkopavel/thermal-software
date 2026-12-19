import { ZEMAITIS_ACTIVITY } from '../constants/zemaitis-activity.constants';

/**
 * Water activity from an osmotic coefficient for one salt.
 * Equation (2.30): ln a_w = −(M_s ν m / 1000) φ.
 */
export class ZemaitisWaterActivity {
  static fromOsmotic(
    osmoticCoefficient: number,
    molality: number,
    nu: number,
    solventMolarMassGMol: number = ZEMAITIS_ACTIVITY.WATER_MOLAR_MASS_G_MOL,
  ): number | undefined {
    if (!(molality >= 0) || !(nu > 0) || !(solventMolarMassGMol > 0)) return undefined;
    if (!Number.isFinite(osmoticCoefficient)) return undefined;
    const lnAw = -((solventMolarMassGMol * nu * molality) / 1000) * osmoticCoefficient;
    const aw = Math.exp(lnAw);
    return Number.isFinite(aw) && aw > 0 && aw <= 1 ? aw : undefined;
  }
}
