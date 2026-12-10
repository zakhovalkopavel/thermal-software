import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { ValueBasis } from './value-basis.type';

/**
 * Single quenchant property observation or correlation point.
 * Format id: `quenchant-property`.
 */
export type QuenchantProperty = {
  format: DatasetFormatBlock;
  id: string;
  quenchant: string;
  property: string;
  T: number;
  concentration: number;
  value: number;
  unit: string;
  confidence: HeatTreatmentConfidence;
  basis: ValueBasis;
};
