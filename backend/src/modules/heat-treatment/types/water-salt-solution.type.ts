import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { ValueBasis } from './value-basis.type';
import { WaterSaltSolutionRow } from './water-salt-solution-row.type';

/**
 * Aqueous salt-solution properties — one handbook-style row per concentration.
 * Format id: `water-salt-solution`.
 */
export type WaterSaltSolution = {
  format: DatasetFormatBlock;
  id: string;
  quenchant: string;
  /** Kelvin; omitted only if rows carry per-row T. */
  T?: number;
  confidence: HeatTreatmentConfidence;
  basis: ValueBasis;
  /** Property name → SI unit string. */
  units: Record<string, string>;
  rows: WaterSaltSolutionRow[];
};
