/** One liquid with measured heat-transfer data. */
export type HtcDataFluidSummary = {
  compoundId: string;
  name: string;
  formula: string;
  displayFormula: string;
  cas: string | null;
  sets: Record<string, number>;
  points: number;
};
