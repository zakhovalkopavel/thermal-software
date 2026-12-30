/**
 * Peak flux of `KalininBerlinKostiouk1987` eq. (60), p. 316, for a vertical wall.
 * The English print omits the latent heat; it is restored from the cited Kutateladze form.
 */
export const KALININ_PEAK_FLUX = {
  coefficient: 0.137,
  orientationLimit_deg: 190,
  verticalAngle_deg: 90,
  subcoolCoefficient: 0.065,
  densityExponent: 0.8,
} as const;
