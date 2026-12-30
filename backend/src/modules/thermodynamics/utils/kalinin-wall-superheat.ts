import { KALININ_WETTING } from '../constants/kalinin-wetting.constants';

/** Wall superheats of the film crisis and of the peak flux, `KalininBerlinKostiouk1987` (62), (63). */
export class KalininWallSuperheat {
  /** Eq. (62). `beta` is the liquid-to-wall ratio of thermal effusivities. */
  static minimumK(input: {
    criticalTemperature_K: number;
    bathTemperature_K: number;
    beta: number;
    contactAngle_deg: number;
  }): number {
    const wetting = (1 + Math.cos((input.contactAngle_deg * Math.PI) / 180)) / 2;
    const wall = KALININ_WETTING.intercept
      + KALININ_WETTING.rootCoefficient * Math.sqrt(input.beta)
      + input.beta ** 2;
    return (input.criticalTemperature_K - input.bathTemperature_K) * wall * wetting;
  }

  /** Eq. (63). */
  static peakK(minimumSuperheat_K: number): number {
    return KALININ_WETTING.peakToMinimumRatio * minimumSuperheat_K;
  }
}
