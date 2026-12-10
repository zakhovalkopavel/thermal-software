import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { ConcentrationTemperaturePoint } from './concentration-temperature-point.type';
import { DatasetFormatBlock } from './dataset-format-block.type';

/**
 * Boiling, ice or hydrate branch of a water–salt system.
 * Format id: `solution-phase-equilibrium`.
 * `branch` is `boiling`, `ice`, or a hydrate name from the source.
 */
export type SolutionPhaseEquilibrium = {
  format: DatasetFormatBlock;
  id: string;
  solute: string;
  branch: string;
  pressure?: number;
  series: ConcentrationTemperaturePoint[];
  validRange: { concentrationMin: number; concentrationMax: number; temperatureMin: number; temperatureMax: number };
  model: 'table' | 'fitted';
  confidence: HeatTreatmentConfidence;
  ref: string;
  page?: number;
};
