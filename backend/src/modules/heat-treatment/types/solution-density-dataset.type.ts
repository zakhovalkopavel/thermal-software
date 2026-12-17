import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { LaliberteDensityCoefficients } from './laliberte-density-coefficients.type';
import { SolutionDensityMeasurement } from './solution-density-measurement.type';
import { LiteratureBasis } from './literature-basis.type';

/**
 * Measurements plus the published density fit for one solute.
 * Format id: `solution-density-dataset`.
 */
export type SolutionDensityDataset = {
  format: DatasetFormatBlock;
  id: string;
  solute: string;
  property: string;
  equation: string;
  coefficients: LaliberteDensityCoefficients;
  validRange: {
    temperatureMinC: number;
    temperatureMaxC: number;
    massFractionMin: number;
    massFractionMax: number;
  };
  statistics: Record<string, number>;
  references: Array<{ number: string; text: string }>;
  pages: number[];
  units: Record<string, string>;
  confidence: HeatTreatmentConfidence;
  basis: LiteratureBasis;
  rows: SolutionDensityMeasurement[];
};
