/** Result of inverting a vapour-pressure equation for Tb(P). */
export type BoilingTemperatureSolve = {
  T_K: number;
  /** True when the solved T lies outside the equation's published [min, max]. */
  extrapolated: boolean;
};
