/**
 * One stored experimental (or digitised) solution measurement in SI units.
 */
export type SolutionMeasurementPoint = {
  temperatureK: number;
  massFraction: number;
  value: number;
  unit: string;
  source?: string;
  ref?: string;
  page?: number;
};
