import { CHEMISTRY } from '../../../common/chemistry';
import { SolutionDataStore } from './solution-data-store';

/**
 * Mass fraction ↔ molality for one aqueous solute.
 * Uses molar mass from the linked compound-data record when present.
 */
export class SolutionMolality {
  /**
   * m = 1000 w / (M_g (1 − w)), with M_g in g/mol.
   * Returns undefined at w ≥ 1 or when molar mass is missing.
   */
  static fromMassFraction(solute: string, massFraction: number): number | undefined {
    if (!(massFraction >= 0) || !(massFraction < 1)) return undefined;
    if (massFraction === 0) return 0;
    const mrKgMol = SolutionDataStore.molarMassKgMol(solute);
    if (mrKgMol === undefined) return undefined;
    const mrGMol = mrKgMol * CHEMISTRY.GRAMS_PER_KILOGRAM;
    const molality = (CHEMISTRY.GRAMS_PER_KILOGRAM * massFraction)
      / (mrGMol * (1 - massFraction));
    return Number.isFinite(molality) && molality >= 0 ? molality : undefined;
  }

  /**
   * w = m M_g / (1000 + m M_g), with M_g in g/mol.
   * Returns undefined when molar mass is missing or w leaves [0, 1).
   */
  static toMassFraction(solute: string, molality: number): number | undefined {
    if (!(molality >= 0)) return undefined;
    if (molality === 0) return 0;
    const mrKgMol = SolutionDataStore.molarMassKgMol(solute);
    if (mrKgMol === undefined) return undefined;
    const mrGMol = mrKgMol * CHEMISTRY.GRAMS_PER_KILOGRAM;
    const massFraction = (molality * mrGMol)
      / (CHEMISTRY.GRAMS_PER_KILOGRAM + molality * mrGMol);
    return Number.isFinite(massFraction) && massFraction >= 0 && massFraction < 1
      ? massFraction
      : undefined;
  }
}
