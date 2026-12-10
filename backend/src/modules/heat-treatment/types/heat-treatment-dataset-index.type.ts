import { DatasetFormatBlock } from './dataset-format-block.type';
import { HeatTreatmentDatasetIndexEntry } from './heat-treatment-dataset-index-entry.type';

/**
 * Catalog of promoted heat-treatment dataset files under shared/processed/heat-treatment.
 * Starts empty — entries are added only when sourced data is wired.
 */
export type HeatTreatmentDatasetIndex = {
  format: DatasetFormatBlock;
  kinds: Record<string, { entries: Record<string, HeatTreatmentDatasetIndexEntry> }>;
};
