import { DatasetFormatBlock } from './dataset-format-block.type';
import { SolutionPropertyCorrelation } from './solution-property-correlation.type';

/**
 * One literature source, one compound: every correlation for that solute.
 * Format id: `solution-compound`.
 */
export type SolutionCompound = {
  format: DatasetFormatBlock;
  id: string;
  solute: string;
  source: string;
  correlations: SolutionPropertyCorrelation[];
};
