import type { SolutionMeasuredNearbyPoint } from './solution-measured-nearby-point.type';

export type PropertyPrediction = {
  flag: 'in_range' | 'extrapolated' | 'refused';
  value: number | null;
  unit?: string;
  ref?: string;
  page?: number;
  confidence?: string;
  message?: string;
  measuredNearby?: SolutionMeasuredNearbyPoint | null;
};
