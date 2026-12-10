import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { QuenchantModelParameterName } from '../enums/quenchant-model-parameter-name.enum';
import { ArgumentDescriptor } from './argument-descriptor.type';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { XySeriesPoint } from './xy-series-point.type';

/**
 * Kobasko / boiling-window parameter series.
 * Format id: `quenchant-model-parameter`.
 */
export type QuenchantModelParameter = {
  format: DatasetFormatBlock;
  id: string;
  quenchantClass: string;
  parameter: QuenchantModelParameterName | string;
  argument: ArgumentDescriptor;
  series: XySeriesPoint[];
  conditions: string;
  confidence: HeatTreatmentConfidence;
  ref: string;
  page?: number;
};
