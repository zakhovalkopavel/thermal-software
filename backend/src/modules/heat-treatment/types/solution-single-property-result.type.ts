import { PropertyPrediction } from './property-prediction.type';

/**
 * One property evaluation with the model that produced it.
 */
export type SolutionSinglePropertyResult = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  property: string;
  model?: string;
  availableModels: string[];
  result: PropertyPrediction;
};
