import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { TemperatureHtcPoint } from './temperature-htc-point.type';

/**
 * Reconstructed h(T_surface) profile from a cooling curve.
 * Format id: `quench-htc-profile`.
 */
export type QuenchHtcProfile = {
  format: DatasetFormatBlock;
  id: string;
  quenchant: string;
  conditions: string;
  series: TemperatureHtcPoint[];
  fitResidual: number;
  sourceCurveId: string;
  confidence: HeatTreatmentConfidence;
  ref: string;
  page?: number;
};
