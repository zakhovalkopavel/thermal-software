/**
 * Aqueous thermal-conductivity or viscosity model, or a measured table
 * printed beside one. Coefficient files and measurement files are separate
 * so a calculated grid is not stored as a measurement. Author-calculated
 * results used as tests are a third file, content 'checkpoints'.
 */
export type SolutionConductivityModel = {
  format: { id: string; version: number };
  id: string;
  content: 'coefficients' | 'measurements' | 'checkpoints';
  properties: string[];
  confidence: string;
  basis: { ref: string; pages?: string };
  units: Record<string, string>;
  equations?: Array<{ id: string; text: string }>;
  ranges?: Array<Record<string, number | string>>;
  ions?: Array<Record<string, unknown>>;
  salts?: Array<Record<string, unknown>>;
  systems?: Array<Record<string, unknown>>;
  conductivityPairs?: Array<Record<string, unknown>>;
  sources?: Array<{ id: string; citedWork: string }>;
  tables?: Array<Record<string, unknown>>;
  speciation?: Record<string, unknown>;
  constants?: Record<string, number>;
  notes?: string[];
};
