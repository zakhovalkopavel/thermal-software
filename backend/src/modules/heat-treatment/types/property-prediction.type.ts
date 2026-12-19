import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { SolutionMeasurementPoint } from './solution-measurement-point.type';

/**
 * One predicted solution property with its range flag.
 * `value` is always present: a finite SI number, or `null` when refused.
 * `measuredNearby` is the single closest stored measurement when the main
 * value is not itself that measurement. Omitted when `value` is measured.
 */
export type PropertyPrediction = {
  flag: PropertyRangeFlag;
  value: number | null;
  unit?: string;
  ref?: string;
  page?: number;
  confidence?: HeatTreatmentConfidence;
  message?: string;
  measuredNearby?: SolutionMeasurementPoint | null;
};
