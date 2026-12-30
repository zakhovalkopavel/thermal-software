import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { BOILING_CURVE } from '../constants/boiling-curve.constants';
import { BoilingBathProps } from '../types/boiling-bath-props.type';
import { BoilingVapourProps } from '../types/boiling-vapour-props.type';

/** `DhirPurohit1978` eqs. (35)-(37), p. 61, written as heat flux. */
export class DhirPurohitFilm {
  static flux(input: {
    deltaT_K: number;
    deltaT_sub_K: number;
    T_sat_K: number;
    length_m: number;
    rho_l_kg_m3: number;
    h_fg_J_kg: number;
    vapour: BoilingVapourProps;
    bath?: BoilingBathProps;
  }): number {
    const wall_K = input.T_sat_K + input.deltaT_K;
    return DhirPurohitFilm.filmCoefficient(input) * input.deltaT_K
      + DhirPurohitFilm.bathCoefficient(input.bath, input.deltaT_sub_K, input.length_m) * input.deltaT_sub_K
      + PHYSICAL_CONSTANTS.STEFAN_BOLTZMANN_W_M2K4 * (wall_K ** 4 - input.T_sat_K ** 4);
  }

  private static filmCoefficient(input: {
    deltaT_K: number;
    length_m: number;
    rho_l_kg_m3: number;
    h_fg_J_kg: number;
    vapour: BoilingVapourProps;
  }): number {
    const { vapour, length_m } = input;
    const latent = input.h_fg_J_kg
      + BOILING_CURVE.filmLatentHeatCoefficient * vapour.cp_J_kgK * input.deltaT_K;
    const group = (PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 * vapour.rho_kg_m3
      * (input.rho_l_kg_m3 - vapour.rho_kg_m3) * latent * length_m ** 3)
      / (vapour.mu_Pa_s * vapour.lambda_W_mK * input.deltaT_K);
    return BOILING_CURVE.filmCoefficient * (vapour.lambda_W_mK / length_m)
      * group ** BOILING_CURVE.quarterPower;
  }

  private static bathCoefficient(
    bath: BoilingBathProps | undefined,
    deltaT_sub_K: number,
    length_m: number,
  ): number {
    if (!bath || !(deltaT_sub_K > 0)) return 0;
    const group = (PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 * bath.rho_kg_m3 ** 2 * bath.cp_J_kgK
      * bath.beta_1_K * deltaT_sub_K * length_m ** 3) / (bath.mu_Pa_s * bath.lambda_W_mK);
    return BOILING_CURVE.bathCoefficient * (bath.lambda_W_mK / length_m)
      * group ** BOILING_CURVE.quarterPower;
  }
}
