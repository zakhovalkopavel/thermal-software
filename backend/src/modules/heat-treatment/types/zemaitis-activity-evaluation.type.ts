import { PropertyPrediction } from './property-prediction.type';

/**
 * One Zemaitis model evaluation for a solution state.
 */
export type ZemaitisActivityEvaluation = {
  model: 'pitzer' | 'bromley' | 'meissner' | 'chen';
  meanIonicActivityCoefficient: PropertyPrediction;
  waterActivity: PropertyPrediction;
};
