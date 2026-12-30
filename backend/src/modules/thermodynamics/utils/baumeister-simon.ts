import { erfc } from '../../../common/utils/math';
import { LEIDENFROST } from '../constants/leidenfrost.constants';

/** Bernardin 1999 eq. (1): Baumeister–Simon Leidenfrost temperature in SI units. */
export class BaumeisterSimon {
  static temperatureK(input: {
    T_f_K: number;
    criticalTemperature_K: number;
    wallRho_kg_m3: number;
    wallAtomicWeight: number;
    sigma_N_m: number;
    wallLambda_W_mK: number;
    wallCp_J_kgK: number;
  }): number {
    const beta = 1 / (input.wallLambda_W_mK * input.wallRho_kg_m3 * input.wallCp_J_kgK);
    const wetting = Math.pow(input.wallRho_kg_m3 / input.wallAtomicWeight, LEIDENFROST.baumeisterDensityExponent)
      / input.sigma_N_m;
    const numerator = LEIDENFROST.baumeisterTcFactor * input.criticalTemperature_K
      * (1 - Math.exp(-LEIDENFROST.baumeisterWettingCoeff * Math.sqrt(wetting)))
      - input.T_f_K;
    const denom = Math.exp(LEIDENFROST.baumeisterBetaScale * beta)
      * erfc(LEIDENFROST.baumeisterErfcScale * Math.sqrt(beta));
    return input.T_f_K + numerator / denom;
  }
}
