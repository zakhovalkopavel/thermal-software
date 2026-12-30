import { erfc } from '../../../common/utils/math';
import { LEIDENFROST } from '../constants/leidenfrost.constants';

/**
 * De Salve–Panella form reprinted by the Darr review.
 * The pipe-flow gate row stays held. A forced method call evaluates this form.
 */
export class DeSalvePanella {
  static temperatureK(input: {
    T_sat_K: number;
    criticalTemperature_K: number;
    massFlux_kg_m2s: number;
    wallLambda: number;
    wallRho: number;
    wallCp: number;
  }): number {
    const beta = 1 / (input.wallLambda * input.wallRho * input.wallCp);
    const flow = 1 + LEIDENFROST.deSalveFlowCoeff * Math.pow(input.massFlux_kg_m2s, LEIDENFROST.deSalveFlowExponent);
    const numerator = LEIDENFROST.deSalvePrefactor
      * (LEIDENFROST.baumeisterTcFactor * input.criticalTemperature_K - input.T_sat_K)
      * flow;
    const denom = Math.exp(LEIDENFROST.deSalveBetaScale * beta)
      * erfc(LEIDENFROST.deSalveErfcScale * Math.sqrt(beta));
    return input.T_sat_K + numerator / denom;
  }
}
