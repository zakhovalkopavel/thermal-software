/**
 * Printed Pitzer temperature slopes (`property` `pitzerBetaDerivative`).
 * Divide each by 10^printedTimes10To[i] before use.
 */
export type PitzerBetaDerivativeCoefficients = {
  dBeta0dT: number;
  dBeta1dT: number;
  dBeta2dT?: number;
  dCPhidT: number;
};
