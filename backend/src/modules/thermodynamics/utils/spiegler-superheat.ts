import { LEIDENFROST } from '../constants/leidenfrost.constants';

/**
 * Spiegler maximum liquid superheat at zero pressure.
 * Carbajo 1985 p. 36, eq. (22): T_MS = (27/32) T_cr.
 */
export class SpieglerSuperheat {
  static temperatureK(criticalTemperature_K: number): number | undefined {
    if (!(criticalTemperature_K > 0)) return undefined;
    return LEIDENFROST.spieglerFactor * criticalTemperature_K;
  }
}
