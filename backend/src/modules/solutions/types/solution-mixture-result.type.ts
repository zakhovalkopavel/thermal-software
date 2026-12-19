import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SolutionComponent } from './solution-component.type';

/**
 * Mixture evaluation: measured points when the stored composition matches,
 * otherwise Laliberté 2009 transport and Magomedov or Mohamad λ.
 */
export type SolutionMixtureResult = {
  components: SolutionComponent[];
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  waterActivity: PropertyPrediction;
  meanIonicActivityCoefficient: PropertyPrediction;
  boilingTemperature: PropertyPrediction;
  saturationConcentration: PropertyPrediction;
  boilingSaturation: PropertyPrediction;
  density: PropertyPrediction;
  viscosity: PropertyPrediction;
  thermalConductivity: PropertyPrediction;
  heatCapacity: PropertyPrediction;
  surfaceTension: PropertyPrediction;
};
