import type { PropertyPrediction } from './property-prediction.type';

export type SolutionPropertySweepPoint = {
  axisValue: number;
  temperatureK: number;
  massFraction: number;
  waterActivity: PropertyPrediction;
  meanIonicActivityCoefficient: PropertyPrediction;
  density: PropertyPrediction;
  viscosity: PropertyPrediction;
  thermalConductivity: PropertyPrediction;
  heatCapacity: PropertyPrediction;
  surfaceTension: PropertyPrediction;
};
