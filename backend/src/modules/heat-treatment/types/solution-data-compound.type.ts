import { SolutionDataApproximationLink } from './solution-data-approximation-link.type';

/**
 * Compound-centric solution-data file (`format.id` = `solution-data-compound`).
 */
export type SolutionDataCompound = {
  format: { id: string; version: number };
  id: string;
  solute: string;
  experimental?: Record<string, unknown>;
  approximations?: Record<string, SolutionDataApproximationLink[]>;
};
