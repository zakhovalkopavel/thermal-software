/**
 * Arguments for evaluating one solution-data model for one property.
 */
export type SolutionModelEvaluateArgs = {
  solute: string;
  property: string;
  modelId: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  waterLambda?: number;
  waterSigma?: number;
  waterActivity?: number;
  meanActivity?: number;
  chargeType?: string;
  criticalTemperatureK?: number;
};
