/**
 * State at which the bundled solution-property algorithm is evaluated.
 */
export type SolutionPropertyQuery = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  /** When false, keep the correlation even if a stored measurement matches. */
  preferMeasured?: boolean;
};
