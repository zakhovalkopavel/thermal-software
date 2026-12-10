import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { QuenchCoolingTimeRow } from './quench-cooling-time-row.type';
import { QuenchProbe } from './quench-probe.type';

/**
 * Tabulated cooling times (e.g. French & Hamill style).
 * Format id: `quench-cooling-time-table`.
 */
export type QuenchCoolingTimeTable = {
  format: DatasetFormatBlock;
  id: string;
  quenchant: string;
  bathTemperature: number;
  agitation: string;
  probe: QuenchProbe;
  initialTemperature: number;
  rows: QuenchCoolingTimeRow[];
  confidence: HeatTreatmentConfidence;
  ref: string;
  page?: number;
};
