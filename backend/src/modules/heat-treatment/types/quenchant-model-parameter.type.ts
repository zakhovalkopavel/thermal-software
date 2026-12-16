import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { QuenchantModelParameterName } from '../enums/quenchant-model-parameter-name.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { QuenchantModelParameterRow } from './quenchant-model-parameter-row.type';
import { ValueBasis } from './value-basis.type';

/**
 * One Kobasko / boiling-window parameter table (one file per parameter).
 * Format id: `quenchant-model-parameter`.
 */
export type QuenchantModelParameter = {
  format: DatasetFormatBlock;
  id: string;
  parameter: QuenchantModelParameterName | string;
  quenchantClass: string;
  conditions: string;
  confidence: HeatTreatmentConfidence;
  basis: ValueBasis;
  /** Column name → unit (numeric columns only). */
  units: Record<string, string>;
  rows: QuenchantModelParameterRow[];
  /**
   * Optional source LaTeX from OCR (boiling-window theory).
   * Each entry: `{ id, latex }` with printed equation number when available.
   */
  equations?: Array<{ id: string; latex: string }>;
  /** Axis-calibration uncertainty for digitised plots (same keys as ``units``). */
  calibrationError?: Record<string, number>;
};
