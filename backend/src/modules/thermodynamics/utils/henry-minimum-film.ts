import { MINIMUM_FILM } from '../constants/minimum-film.constants';

/**
 * Henry wall-property correction. ICONE10-22520 eq. (2), same relation as
 * Carbajo 1985 eq. (20). Liquid properties at the bulk temperature, wall
 * properties at the wall temperature.
 */
export class HenryMinimumFilm {
  static temperatureK(input: {
    berensonTemperature_K: number;
    T_fluid_K: number;
    T_sat_K: number;
    liquidLambda_W_mK: number;
    liquidRho_kg_m3: number;
    liquidCp_J_kgK: number;
    wallLambda_W_mK: number;
    wallRho_kg_m3: number;
    wallCp_J_kgK: number;
    h_fg_J_kg: number;
  }): number | undefined {
    const superheat = input.berensonTemperature_K - input.T_sat_K;
    const wallInertia = input.wallLambda_W_mK * input.wallRho_kg_m3 * input.wallCp_J_kgK;
    const liquidInertia = input.liquidLambda_W_mK * input.liquidRho_kg_m3 * input.liquidCp_J_kgK;
    if (
      !(superheat > 0)
      || !(wallInertia > 0)
      || !(liquidInertia > 0)
      || !(input.wallCp_J_kgK > 0)
      || !(input.h_fg_J_kg > 0)
    ) {
      return undefined;
    }
    const ratio = Math.sqrt(liquidInertia / wallInertia)
      * input.h_fg_J_kg
      / (input.wallCp_J_kgK * superheat);
    return input.berensonTemperature_K
      + MINIMUM_FILM.henryCoeff
        * (input.berensonTemperature_K - input.T_fluid_K)
        * (ratio ** MINIMUM_FILM.henryExponent);
  }
}
