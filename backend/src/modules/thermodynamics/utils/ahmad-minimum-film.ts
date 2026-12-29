import { AHMAD_MINIMUM_FILM } from '../constants/ahmad-minimum-film.constants';

/** Ahmad 2024 cryogen minimum-film temperature and flux. */
export class AhmadMinimumFilm {
  static temperatureK(input: {
    T_sat_K: number;
    criticalTemperature_K: number;
    liquidInertia: number;
    wallInertia: number;
    surfaceFactor: number;
  }): number | undefined {
    const factor = AhmadMinimumFilm.cleanFactor(input.liquidInertia, input.wallInertia);
    if (factor === undefined || !(input.surfaceFactor > 0)) return undefined;
    return input.T_sat_K
      + (input.criticalTemperature_K - input.T_sat_K) * factor * input.surfaceFactor;
  }

  static cleanSuperheatK(input: {
    T_sat_K: number;
    criticalTemperature_K: number;
    liquidInertia: number;
    wallInertia: number;
  }): number | undefined {
    const factor = AhmadMinimumFilm.cleanFactor(input.liquidInertia, input.wallInertia);
    if (factor === undefined) return undefined;
    return (input.criticalTemperature_K - input.T_sat_K) * factor;
  }

  static flux_W_m2(input: {
    vapourCp_J_kgK: number;
    vapourLambda_W_mK: number;
    vapourMu_Pa_s: number;
    vapourRho_kg_m3: number;
    liquidRho_kg_m3: number;
    g_m_s2: number;
    cleanSuperheat_K: number;
    surfaceFactor: number;
  }): number | undefined {
    const deltaRho = input.liquidRho_kg_m3 - input.vapourRho_kg_m3;
    if (
      !(input.vapourCp_J_kgK > 0)
      || !(input.vapourLambda_W_mK > 0)
      || !(input.vapourMu_Pa_s > 0)
      || !(input.vapourRho_kg_m3 > 0)
      || !(deltaRho > 0)
      || !(input.g_m_s2 > 0)
      || !(input.surfaceFactor > 0)
    ) {
      return undefined;
    }
    const group = (input.vapourCp_J_kgK * input.vapourLambda_W_mK ** 2 / input.vapourMu_Pa_s)
      * input.vapourRho_kg_m3 * input.g_m_s2 * deltaRho;
    const bracket = AHMAD_MINIMUM_FILM.fluxSuperheatIntercept
      + AHMAD_MINIMUM_FILM.fluxSuperheatSlope
        * (input.cleanSuperheat_K ** AHMAD_MINIMUM_FILM.fluxSuperheatExponent);
    if (!(group > 0) || !(bracket > 0)) return undefined;
    return AHMAD_MINIMUM_FILM.fluxPrefactor
      * (group ** AHMAD_MINIMUM_FILM.fluxGroupExponent)
      * (bracket ** AHMAD_MINIMUM_FILM.fluxBracketExponent)
      * input.surfaceFactor;
  }

  static temperatureSurfaceFactor(input: {
    oxidized: boolean;
    coated: boolean;
    coatingThickness_m?: number;
    coatingLambda_W_mK?: number;
    inclination_deg?: number;
  }): number | undefined {
    if (input.coated) {
      return AhmadMinimumFilm.coatedFactor(
        input.coatingThickness_m,
        input.coatingLambda_W_mK,
        input.inclination_deg,
        AHMAD_MINIMUM_FILM.coatedTemperatureOffset_m,
        AHMAD_MINIMUM_FILM.coatedTemperatureThicknessExponent,
        AHMAD_MINIMUM_FILM.coatedTemperatureConductivityScale,
        AHMAD_MINIMUM_FILM.coatedTemperatureConductivityExponent,
        AHMAD_MINIMUM_FILM.coatedTemperatureAngleOffset,
        AHMAD_MINIMUM_FILM.coatedTemperatureAngleExponent,
      );
    }
    if (input.oxidized) return AHMAD_MINIMUM_FILM.oxidizedTemperatureFactor;
    return AHMAD_MINIMUM_FILM.cleanFactor;
  }

  static fluxSurfaceFactor(input: {
    oxidized: boolean;
    coated: boolean;
    coatingThickness_m?: number;
    coatingLambda_W_mK?: number;
    inclination_deg?: number;
  }): number | undefined {
    if (input.coated) {
      return AhmadMinimumFilm.coatedFactor(
        input.coatingThickness_m,
        input.coatingLambda_W_mK,
        input.inclination_deg,
        AHMAD_MINIMUM_FILM.coatedFluxOffset_m,
        AHMAD_MINIMUM_FILM.coatedFluxThicknessExponent,
        AHMAD_MINIMUM_FILM.coatedFluxConductivityScale,
        AHMAD_MINIMUM_FILM.coatedFluxConductivityExponent,
        AHMAD_MINIMUM_FILM.coatedFluxAngleOffset,
        AHMAD_MINIMUM_FILM.coatedFluxAngleExponent,
      );
    }
    if (input.oxidized) return AHMAD_MINIMUM_FILM.oxidizedFluxFactor;
    return AHMAD_MINIMUM_FILM.cleanFactor;
  }

  private static cleanFactor(liquidInertia: number, wallInertia: number): number | undefined {
    if (!(liquidInertia > 0) || !(wallInertia > 0)) return undefined;
    return AHMAD_MINIMUM_FILM.intercept
      + AHMAD_MINIMUM_FILM.slope * ((liquidInertia / wallInertia) ** AHMAD_MINIMUM_FILM.inertiaExponent);
  }

  private static coatedFactor(
    thickness_m: number | undefined,
    lambda_W_mK: number | undefined,
    inclination_deg: number | undefined,
    offset_m: number,
    thicknessExponent: number,
    conductivityScale: number,
    conductivityExponent: number,
    angleOffset: number,
    angleExponent: number,
  ): number | undefined {
    if (
      thickness_m === undefined
      || lambda_W_mK === undefined
      || inclination_deg === undefined
      || !(thickness_m > offset_m)
      || !(lambda_W_mK > 0)
    ) {
      return undefined;
    }
    return ((thickness_m - offset_m) ** thicknessExponent)
      / (((conductivityScale * lambda_W_mK) ** conductivityExponent)
        * ((inclination_deg + angleOffset) ** angleExponent));
  }
}
