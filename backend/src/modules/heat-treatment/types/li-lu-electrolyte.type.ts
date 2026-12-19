/**
 * One electrolyte term for Li & Lu equations (14), (25), and (29).
 * Activity is supplied by the caller.
 */
export type LiLuElectrolyte = {
  gammaInfinity: number;
  k: number;
  activity: number;
};
