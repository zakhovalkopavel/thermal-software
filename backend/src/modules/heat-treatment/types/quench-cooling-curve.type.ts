import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { QuenchProbe } from './quench-probe.type';
import { TemperatureTimePoint } from './temperature-time-point.type';

/**
 * Digitised or tabulated probe cooling curve.
 * Format id: `quench-cooling-curve`.
 */
export type QuenchCoolingCurve = {
  format: DatasetFormatBlock;
  id: string;
  quenchant: string;
  bathTemperature: number;
  agitation: string;
  probe: QuenchProbe;
  initialTemperature: number;
  series: TemperatureTimePoint[];
  calibrationError?: number;
  confidence: HeatTreatmentConfidence;
  ref: string;
  page?: number;
};
