import type { TemperatureRange } from './temperature-range.type';

export type SolidConductorSummary = {
  compoundId: string;
  name: string;
  formula: string;
  group: string;
  elemental: boolean;
  canComputeDiffusivity: boolean;
  lambdaRange_K?: TemperatureRange;
};
