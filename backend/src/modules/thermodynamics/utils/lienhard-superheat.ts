import { MINIMUM_FILM } from '../constants/minimum-film.constants';

/**
 * Lienhard 1976 maximum superheat.
 * Carbajo 1985 p. 37, eq. (24), equivalent to
 * T_MS = T_cr [0.905 + 0.095 (T_sat / T_cr)^8].
 */
export class LienhardSuperheat {
  static temperatureK(T_sat_K: number, criticalTemperature_K: number): number | undefined {
    if (!(criticalTemperature_K > 0) || !(T_sat_K > 0)) return undefined;
    const ratio = T_sat_K / criticalTemperature_K;
    return criticalTemperature_K * (
      MINIMUM_FILM.lienhardIntercept
      + MINIMUM_FILM.lienhardSlope * (ratio ** MINIMUM_FILM.lienhardExponent)
    );
  }
}
