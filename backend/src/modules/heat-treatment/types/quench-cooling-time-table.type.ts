import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { QuenchCoolingTimeRow } from './quench-cooling-time-row.type';
import { QuenchProbe } from './quench-probe.type';
import { ValueBasis } from './value-basis.type';

/**
 * Cooling-time table for one quenchant (French/Hamill-style columns).
 * Format id: `quench-cooling-time-table`.
 */
export type QuenchCoolingTimeTable = {
  format: DatasetFormatBlock;
  id: string;
  quenchant: string;
  /** Mass fraction when uniform and known. */
  concentration?: number;
  initialTemperature?: number;
  agitation?: string;
  probe?: QuenchProbe;
  confidence: HeatTreatmentConfidence;
  /** Single-source files only; mixed sources keep ``ref``/``page`` on each row. */
  basis?: ValueBasis;
  units: Record<string, string>;
  rows: QuenchCoolingTimeRow[];
};
