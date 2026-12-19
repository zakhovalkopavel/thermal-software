import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { CctAustenitising } from './cct-austenitising.type';
import { CctHardnessLabel } from './cct-hardness-label.type';
import { CctPhaseCurves } from './cct-phase-curves.type';
import { DatasetFormatBlock } from './dataset-format-block.type';

/**
 * Digitised CCT / TTT diagram for one steel and austenitising condition.
 * Format id: `cct-diagram`.
 */
export type CctDiagram = {
  format: DatasetFormatBlock;
  id: string;
  steel: string;
  composition: Record<string, number>;
  austenitising: CctAustenitising;
  phases: CctPhaseCurves[];
  ms?: number;
  mf?: number;
  hardnessLabels: CctHardnessLabel[];
  confidence: HeatTreatmentConfidence;
  ref: string;
  page?: number;
};
