import { SolutionDataSoluteBlock } from './solution-data-solute-block.type';
import { SolutionDataSpeciesRow } from './solution-data-species-row.type';
import { SolutionDataTableGroup } from './solution-data-table-group.type';

/**
 * Aggregated model file (`format.id` = `solution-data-model`).
 * Some models store constants/tables/salts at the root with no solutes map.
 */
export type SolutionDataModel = {
  format: { id: string; version: number };
  id: string;
  model: string;
  content?: string;
  properties?: string[];
  confidence?: string;
  basis?: { ref?: string; page?: number; pages?: number[] | string };
  equations?: Array<{ id: string; expression?: string; text?: string }>;
  constants?: Record<string, number>;
  tables?: Array<{ id?: string; groups?: SolutionDataTableGroup[] }>;
  solutes?: Record<string, SolutionDataSoluteBlock>;
  salts?: SolutionDataSpeciesRow[];
  ions?: SolutionDataSpeciesRow[];
  systems?: SolutionDataSpeciesRow[];
  conductivityPairs?: SolutionDataSpeciesRow[];
  ranges?: Array<Record<string, unknown>>;
  units?: Record<string, string>;
  notes?: string[] | string;
};
