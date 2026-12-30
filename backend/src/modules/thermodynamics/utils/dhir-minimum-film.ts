import { LEIDENFROST } from '../constants/leidenfrost.constants';

/** Dhir 1979 eq. (1) check. The gate does not select this row. */
export class DhirMinimumFilm {
  static temperatureK(deltaT_sub_K: number): number {
    return LEIDENFROST.dhirIntercept_K + LEIDENFROST.dhirSubcoolingSlope * deltaT_sub_K;
  }
}
