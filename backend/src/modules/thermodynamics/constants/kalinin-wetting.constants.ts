/**
 * `KalininBerlinKostiouk1987` eqs. (62) and (63), pp. 316-317, for a vertical wall.
 * Water contact angles are the assumed values of docs/plans/HTC_TRANSITION_BOILING_APPROACH.md.
 */
export const KALININ_WETTING = {
  intercept: 0.16,
  rootCoefficient: 2.5,
  peakToMinimumRatio: 0.6,
  waterCleanAngle_deg: 54,
  waterOxidizedAngle_deg: 0,
} as const;
