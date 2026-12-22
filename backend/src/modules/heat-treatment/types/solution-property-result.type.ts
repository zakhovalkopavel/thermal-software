import { PropertyPrediction } from './property-prediction.type';

/**
 * Activity, boiling, saturation and transport for one solution state.
 * `waterActivity` prefers Conde when registered, otherwise Zemaitis (Pitzer/Bromley).
 * `meanIonicActivityCoefficient` is Zemaitis γ± (Pitzer → Bromley → Meissner → Chen).
 */
export type SolutionPropertyResult = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  waterActivity: PropertyPrediction;
  meanIonicActivityCoefficient: PropertyPrediction;
  boilingTemperature: PropertyPrediction;
  freezeOutConcentration: PropertyPrediction;
  saturationConcentration: PropertyPrediction;
  boilingSaturation: PropertyPrediction;
  density: PropertyPrediction;
  viscosity: PropertyPrediction;
  thermalConductivity: PropertyPrediction;
  heatCapacity: PropertyPrediction;
  surfaceTension: PropertyPrediction;
};
