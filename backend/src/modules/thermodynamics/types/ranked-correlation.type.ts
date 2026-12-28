/** One applicable Nusselt correlation after suitability ranking. */
export type RankedCorrelation = {
  name: string;
  rank: number;
  rangeValid: boolean;
  auto: boolean;
};
