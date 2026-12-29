import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { MINIMUM_FILM } from '../constants/minimum-film.constants';

/**
 * Groeneveld–Stewart water minimum-film temperature.
 * Carbajo 1985 eqs. (46)–(47). Positive quality is taken as zero.
 */
export class GroeneveldStewart {
  static temperatureK(input: {
    P_Pa: number;
    quality: number;
    T_sat_K: number;
    T_satAtLimit_K: number;
    criticalPressure_Pa: number;
  }): number | undefined {
    if (!(input.P_Pa > 0) || !(input.criticalPressure_Pa > input.P_Pa) || !(input.T_sat_K > 0)) {
      return undefined;
    }
    const quality = input.quality > 0 ? 0 : input.quality;
    const P_MPa = input.P_Pa / MINIMUM_FILM.paPerMPa;
    if (P_MPa <= MINIMUM_FILM.groeneveldPressureLimit_MPa) {
      return GroeneveldStewart.celsiusToK(GroeneveldStewart.wallCelsius(P_MPa, quality));
    }
    if (!(input.T_satAtLimit_K > 0)) return undefined;
    const limitWall_K = GroeneveldStewart.celsiusToK(
      GroeneveldStewart.wallCelsius(MINIMUM_FILM.groeneveldPressureLimit_MPa, quality),
    );
    const limitSuperheat = limitWall_K - input.T_satAtLimit_K;
    const Pcr_MPa = input.criticalPressure_Pa / MINIMUM_FILM.paPerMPa;
    const scale = (Pcr_MPa - P_MPa) / (Pcr_MPa - MINIMUM_FILM.groeneveldPressureLimit_MPa);
    return input.T_sat_K + limitSuperheat * scale;
  }

  static equilibriumQuality(input: {
    liquidCp_J_kgK: number;
    h_fg_J_kg: number;
    deltaT_sub_K: number;
  }): number | undefined {
    if (!(input.liquidCp_J_kgK > 0) || !(input.h_fg_J_kg > 0)) return undefined;
    if (!(input.deltaT_sub_K > 0)) return 0;
    return -(input.liquidCp_J_kgK * input.deltaT_sub_K) / input.h_fg_J_kg;
  }

  private static wallCelsius(P_MPa: number, quality: number): number {
    return MINIMUM_FILM.groeneveldIntercept_C
      + MINIMUM_FILM.groeneveldPressureSlope * P_MPa
      - MINIMUM_FILM.groeneveldPressureQuad * P_MPa * P_MPa
      - (MINIMUM_FILM.groeneveldQualityScale * quality)
        / (MINIMUM_FILM.groeneveldQualityDenom + MINIMUM_FILM.groeneveldQualitySlope * P_MPa);
  }

  private static celsiusToK(T_C: number): number {
    return T_C + STANDARD_CONDITIONS.ZERO_CELSIUS_K;
  }
}
