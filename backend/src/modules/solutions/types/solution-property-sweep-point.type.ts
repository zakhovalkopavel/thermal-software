import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';

/** One sweep abscissa and the prediction objects evaluated there. */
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
