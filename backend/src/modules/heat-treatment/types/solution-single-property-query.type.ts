/**
 * Request for one solution property with optional model override.
 */
export type SolutionSinglePropertyQuery = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  /** When set, only this model is tried; unavailable → HTTP 400. */
  model?: string;
  /** When false, keep the correlation even if a stored measurement matches. */
  preferMeasured?: boolean;
};
