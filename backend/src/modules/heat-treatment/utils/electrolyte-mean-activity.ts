import { ElectrolyteStoichiometry } from '../types/electrolyte-stoichiometry.type';
import { ElectrolyteSalt } from './electrolyte-salt';

/**
 * Li & Lu equation (15): a_MX = (ν₊)^ν₊ (ν₋)^ν₋ (γ± m)^ν.
 */
export class ElectrolyteMeanActivity {
  static fromMolality(
    meanIonicActivityCoefficient: number,
    molality: number,
    chargeType: string,
  ): number | undefined {
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    return ElectrolyteMeanActivity.fromStoichiometry(
      meanIonicActivityCoefficient,
      molality,
      stoich,
    );
  }

  static fromStoichiometry(
    meanIonicActivityCoefficient: number,
    molality: number,
    stoich: ElectrolyteStoichiometry,
  ): number | undefined {
    if (!(meanIonicActivityCoefficient > 0) || !(molality >= 0)) return undefined;
    const nu = ElectrolyteSalt.nu(stoich);
    const prefactor = stoich.nuPlus ** stoich.nuPlus * stoich.nuMinus ** stoich.nuMinus;
    const value = prefactor * (meanIonicActivityCoefficient * molality) ** nu;
    return Number.isFinite(value) && value >= 0 ? value : undefined;
  }
}
