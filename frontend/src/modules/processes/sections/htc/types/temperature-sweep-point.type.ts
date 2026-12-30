import type { DimensionlessResult } from './dimensionless-result.type';

export type TemperatureSweepPoint = {
  T_fluid_K: number;
  result?: DimensionlessResult;
  error?: Error;
};
