import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';

/**
 * One predicted solution property with its range flag.
 * A refused result has no value.
 */
export type PropertyPrediction = {
  flag: PropertyRangeFlag;
  value?: number;
  unit?: string;
  ref?: string;
  page?: number;
  confidence?: HeatTreatmentConfidence;
  message?: string;
};
