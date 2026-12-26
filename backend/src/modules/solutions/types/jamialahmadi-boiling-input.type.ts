/** Inputs for the Jamialahmadi 2004 electrolyte pool-boiling coefficient. */
export type JamialahmadiBoilingInput = {
  solute: string;
  concentrationKgM3: number;
  densityKgM3: number;
  latentHeatJKg: number;
  reducedPressure: number;
  lambdaWmK: number;
  heatCapacityJKgK: number;
  waterLambdaWmK: number;
  waterDensityKgM3: number;
  waterHeatCapacityJKgK: number;
};
