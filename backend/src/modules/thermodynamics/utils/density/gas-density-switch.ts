import { GAS_DENSITY_SWITCH } from '../../constants/gas-density-switch.constants';
import { DensityModel } from '../../enums/density-model.enum';
import { GasDensitySwitchInput } from '../../types/gas-density-switch-input.type';

/**
 * Selects ideal gas, Peng–Robinson, or Helmholtz from T_r and P_r.
 * Refs: [CoolProp], [Poling5].
 */
export class GasDensitySwitch {
  static select(input: GasDensitySwitchInput): DensityModel {
    if (input.requested === DensityModel.Ideal) {
      GasDensitySwitch.assertIdealAllowed(input);
      return DensityModel.Ideal;
    }
    if (input.requested === DensityModel.PengRobinson) {
      if (input.pureWater) {
        throw new Error('Peng–Robinson density is not used for pure water or steam');
      }
      if (!input.allPengRobinson) {
        throw new Error('Peng–Robinson density requires T_c, P_c and ω for every species');
      }
      return DensityModel.PengRobinson;
    }
    if (input.requested === DensityModel.Helmholtz) {
      if (!input.allCoolprop) {
        throw new Error('Helmholtz density requires a CoolProp key for every species');
      }
      return DensityModel.Helmholtz;
    }
    return GasDensitySwitch.selectAuto(input);
  }

  static idealMaxPr(Tr: number): number {
    return GasDensitySwitch.bandMaxPr(Tr, GAS_DENSITY_SWITCH.IDEAL_BANDS);
  }

  static pengRobinsonMaxPr(Tr: number): number {
    return GasDensitySwitch.bandMaxPr(Tr, GAS_DENSITY_SWITCH.PENG_ROBINSON_BANDS);
  }

  private static selectAuto(input: GasDensitySwitchInput): DensityModel {
    if (GasDensitySwitch.idealAllowed(input)) return DensityModel.Ideal;
    if (
      !input.pureWater
      && input.allPengRobinson
      && input.hasCriticals
      && input.Pr <= GasDensitySwitch.pengRobinsonMaxPr(input.Tr)
    ) {
      return DensityModel.PengRobinson;
    }
    if (input.allCoolprop) return DensityModel.Helmholtz;
    if (!input.pureWater && input.allPengRobinson) return DensityModel.PengRobinson;
    throw new Error(
      'Gas density refused: state is outside the ideal-gas envelope and neither '
      + 'Peng–Robinson nor Helmholtz data are available',
    );
  }

  private static idealAllowed(input: GasDensitySwitchInput): boolean {
    if (!input.hasCriticals) {
      return input.P_Pa <= GAS_DENSITY_SWITCH.FALLBACK_MAX_P_PA
        && input.T_K >= GAS_DENSITY_SWITCH.FALLBACK_MIN_T_K;
    }
    const maxPr = GasDensitySwitch.idealMaxPr(input.Tr);
    return maxPr > 0 && input.Pr <= maxPr;
  }

  private static assertIdealAllowed(input: GasDensitySwitchInput): void {
    if (!GasDensitySwitch.idealAllowed(input)) {
      throw new Error(
        `Ideal-gas density refused: T_r=${input.Tr.toFixed(3)}, P_r=${input.Pr.toFixed(4)} `
        + 'is outside the ideal-gas envelope',
      );
    }
  }

  private static bandMaxPr(
    Tr: number,
    bands: readonly { minTr: number; maxPr: number }[],
  ): number {
    for (const band of bands) {
      if (Tr >= band.minTr) return band.maxPr;
    }
    return 0;
  }
}
