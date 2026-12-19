/**
 * One coefficient group inside an Aseyev / Matubayasi table.
 */
export type SolutionDataTableGroup = {
  formula?: string;
  coefficients?: Record<string, number | number[]>;
  celsius?: number[];
  massPercentFrom?: number;
  massPercentTo?: number;
  celsiusFrom?: number;
  celsiusTo?: number;
};
