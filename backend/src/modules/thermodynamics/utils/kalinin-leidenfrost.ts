import { LEIDENFROST } from '../constants/leidenfrost.constants';

/** Kalinin 1975 Leidenfrost temperature for a cryogen at rest. */
export class KalininLeidenfrost {
  static temperatureK(input: {
    T_sat_K: number;
    criticalTemperature_K: number;
    liquidLambda: number;
    liquidRho: number;
    liquidCp: number;
    wallLambda: number;
    wallRho: number;
    wallCp: number;
  }): number {
    const ratio = (input.liquidLambda * input.liquidRho * input.liquidCp)
      / (input.wallLambda * input.wallRho * input.wallCp);
    const factor = LEIDENFROST.kalininIntercept + LEIDENFROST.kalininSlope * Math.pow(ratio, 0.25);
    return input.T_sat_K + (input.criticalTemperature_K - input.T_sat_K) * factor;
  }
}
