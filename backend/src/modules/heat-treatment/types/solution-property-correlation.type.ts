import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { DatasetFormatBlock } from './dataset-format-block.type';
import { ValueBasis } from './value-basis.type';

/**
 * Fitted property correlation for a water–salt solution (closed formula + coeffs).
 * Format id: `solution-property-correlation`.
 */
export type SolutionPropertyCorrelation = {
  format: DatasetFormatBlock;
  id: string;
  solute: string;
  property: string;
  equation: string;
  coefficients: Record<string, number | number[]>;
  validRange: {
    concentrationMin: number;
    concentrationMax: number;
    temperatureMin?: number;
    temperatureMax?: number;
  };
  units: Record<string, string>;
  confidence: HeatTreatmentConfidence;
  basis: ValueBasis;
  auxiliaries?: Record<string, unknown>;
};
