import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { MINIMUM_FILM } from '../constants/minimum-film.constants';

/**
 * Berenson 1961 eq. (40) minimum-film superheat.
 * Film-vapour density and conductivity, liquid viscosity. SI form uses
 * Carbajo 1985 eq. (19) denominators so the English \(g_c\) terms stay consistent.
 */
export class BerensonMinimumFilm {
  static superheatK(input: {
    rhoLiquid_kg_m3: number;
    rhoVapour_kg_m3: number;
    h_fg_J_kg: number;
    vapourLambda_W_mK: number;
    sigma_N_m: number;
    liquidMu_Pa_s: number;
    g_m_s2?: number;
  }): number | undefined {
    const g = input.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2;
    const deltaRho = input.rhoLiquid_kg_m3 - input.rhoVapour_kg_m3;
    if (
      !(input.rhoVapour_kg_m3 > 0)
      || !(deltaRho > 0)
      || !(input.h_fg_J_kg > 0)
      || !(input.vapourLambda_W_mK > 0)
      || !(input.sigma_N_m > 0)
      || !(input.liquidMu_Pa_s > 0)
      || !(g > 0)
    ) {
      return undefined;
    }
    const densityTerm = (
      (g * deltaRho) / (input.rhoLiquid_kg_m3 + input.rhoVapour_kg_m3)
    ) ** MINIMUM_FILM.berensonDensityExponent;
    const capillary = (input.sigma_N_m / (g * deltaRho)) ** MINIMUM_FILM.berensonLengthExponent;
    const viscous = (input.liquidMu_Pa_s / (g * deltaRho)) ** MINIMUM_FILM.berensonViscosityExponent;
    return MINIMUM_FILM.berensonPrefactor
      * (input.rhoVapour_kg_m3 * input.h_fg_J_kg / input.vapourLambda_W_mK)
      * densityTerm
      * capillary
      * viscous;
  }
}
