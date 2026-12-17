import { PropertyPrediction } from './property-prediction.type';

/**
 * Activity, boiling, saturation and transport for one solution state.
 */
export type SolutionPropertyResult = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  waterActivity: PropertyPrediction;
  boilingTemperature: PropertyPrediction;
  saturationConcentration: PropertyPrediction;
  boilingSaturation: PropertyPrediction;
  density: PropertyPrediction;
  viscosity: PropertyPrediction;
  thermalConductivity: PropertyPrediction;
  heatCapacity: PropertyPrediction;
  surfaceTension: PropertyPrediction;
};
