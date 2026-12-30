import { SolutionMeasurementPoint } from '../../heat-treatment/types/solution-measurement-point.type';

/** Stored measurements that lie on the fixed coordinate of a property sweep. */
export type SolutionSweepMeasuredSeries = {
  waterActivity: SolutionMeasurementPoint[];
  meanIonicActivityCoefficient: SolutionMeasurementPoint[];
  density: SolutionMeasurementPoint[];
  viscosity: SolutionMeasurementPoint[];
  thermalConductivity: SolutionMeasurementPoint[];
  heatCapacity: SolutionMeasurementPoint[];
  surfaceTension: SolutionMeasurementPoint[];
};
