import type { SolutionMeasuredNearbyPoint } from './solution-measured-nearby-point.type';

export type SolutionSweepMeasuredSeries = {
  waterActivity: SolutionMeasuredNearbyPoint[];
  meanIonicActivityCoefficient: SolutionMeasuredNearbyPoint[];
  density: SolutionMeasuredNearbyPoint[];
  viscosity: SolutionMeasuredNearbyPoint[];
  thermalConductivity: SolutionMeasuredNearbyPoint[];
  heatCapacity: SolutionMeasuredNearbyPoint[];
  surfaceTension: SolutionMeasuredNearbyPoint[];
};
