/**
 * `shared/processed/solution-data/index.json`.
 */
export type SolutionDataIndex = {
  format: { id: string; version: number };
  compounds: {
    entries: Record<string, { path: string; solute: string }>;
  };
  models: {
    entries: Record<string, { path: string; property: string; model: string }>;
  };
};
