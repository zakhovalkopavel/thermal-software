import type { PropertyPrediction } from './property-prediction.type';

export type SolutionPropertyResult = {
  solute?: string;
  components?: Array<{ solute: string; massFraction: number }>;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  liquidTmin_K?: number | null;
  liquidTmax_K?: number | null;
  waterActivity: PropertyPrediction;
  meanIonicActivityCoefficient: PropertyPrediction;
  boilingTemperature: PropertyPrediction;
  freezeOutConcentration?: PropertyPrediction;
  saturationConcentration: PropertyPrediction;
  boilingSaturation: PropertyPrediction;
  density: PropertyPrediction;
  viscosity: PropertyPrediction;
  thermalConductivity: PropertyPrediction;
  heatCapacity: PropertyPrediction;
  surfaceTension: PropertyPrediction;
};
