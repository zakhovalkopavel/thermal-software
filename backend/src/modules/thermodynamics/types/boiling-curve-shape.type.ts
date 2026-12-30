/** Shape constants of the boiling curve between and below its two points. */
export type BoilingCurveShapeConstants = {
  /** Skews the transition branch. */
  p: number;
  /** Log-log slope of the straight nucleate part. */
  n: number;
  /** Superheat ratio at which the nucleate line would reach the peak flux. */
  r: number;
};
