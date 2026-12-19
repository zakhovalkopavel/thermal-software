/**
 * Aqueous surface-tension model coefficients, or author-calculated
 * checkpoints for that model. Coefficient files and checkpoint files are
 * separate so a calculated grid is not stored as a measurement.
 */
export type SolutionSurfaceTensionModel = {
  format: { id: string; version: number };
  id: string;
  content: 'coefficients' | 'checkpoints';
  properties: string[];
  confidence: string;
  basis: { ref: string; pages?: string };
  units: Record<string, string>;
  equations?: Array<{ id: string; text: string }>;
  ranges?: Array<Record<string, number | string>>;
  salts?: Array<Record<string, unknown>>;
  tables?: Array<Record<string, unknown>>;
  notes?: string[];
};
