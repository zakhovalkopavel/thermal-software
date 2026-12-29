import { MINIMUM_FILM } from '../constants/minimum-film.constants';

/**
 * Peterson–Bajorek water minimum-film temperature for vertical cylinders.
 * ICONE10-22520 eqs. (6)–(8). Eq. (8) is used when roughness is omitted.
 */
export class PetersonBajorek {
  static temperatureK(input: {
    berensonTemperature_K: number;
    T_sat_K: number;
    T_fluid_K: number;
    criticalTemperature_K: number;
    liquidLambda_W_mK: number;
    liquidRho_kg_m3: number;
    liquidCp_J_kgK: number;
    wallLambda_W_mK: number;
    wallRho_kg_m3: number;
    wallCp_J_kgK: number;
    h_fg_J_kg: number;
    roughness_um?: number;
  }): number | undefined {
    const homogeneous = PetersonBajorek.homogeneousK(input.T_sat_K, input.criticalTemperature_K);
    if (homogeneous === undefined) return undefined;
    const T_i = Math.min(input.berensonTemperature_K, homogeneous);
    const superheat = T_i - input.T_sat_K;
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
    const inertia = (liquidInertia / wallInertia);
    const jakob = input.h_fg_J_kg / (input.wallCp_J_kgK * superheat);
    const drive = T_i - input.T_fluid_K;
    if (input.roughness_um !== undefined && input.roughness_um > 0) {
      return T_i + MINIMUM_FILM.petersonPrefactor * drive
        * ((input.roughness_um / MINIMUM_FILM.petersonReferenceRoughness_um)
          ** MINIMUM_FILM.petersonRoughnessExponent)
        * (inertia ** MINIMUM_FILM.petersonEffusivityExponent)
        * (jakob ** MINIMUM_FILM.petersonJakobExponent);
    }
    return T_i + MINIMUM_FILM.petersonSmoothPrefactor * drive
      * (inertia ** MINIMUM_FILM.petersonSmoothEffusivityExponent)
      * (jakob ** MINIMUM_FILM.petersonSmoothJakobExponent);
  }

  static homogeneousK(T_sat_K: number, criticalTemperature_K: number): number | undefined {
    if (!(criticalTemperature_K > 0) || !(T_sat_K > 0)) return undefined;
    const ratio = T_sat_K / criticalTemperature_K;
    return criticalTemperature_K * (
      MINIMUM_FILM.lienhardIntercept
      + MINIMUM_FILM.lienhardSlope * (ratio ** MINIMUM_FILM.lienhardExponent)
    );
  }

  static outsidePrintedRange(P_Pa: number, deltaT_sub_K: number): boolean {
    return P_Pa < MINIMUM_FILM.petersonPressureMin_Pa
      || P_Pa > MINIMUM_FILM.petersonPressureMax_Pa
      || deltaT_sub_K > MINIMUM_FILM.petersonSubcoolingMax_K;
  }
}
