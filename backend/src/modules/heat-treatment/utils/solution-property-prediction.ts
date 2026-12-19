import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';

/**
 * Shared PropertyPrediction builders for solution-model evaluators.
 */
export class SolutionPropertyPrediction {
  static ready(
    value: number | undefined,
    unit: string,
    modelId: string,
    ref?: string,
  ): PropertyPrediction | undefined {
    if (value === undefined || !Number.isFinite(value) || value <= 0) return undefined;
    return {
      flag: PropertyRangeFlag.InRange,
      value,
      unit,
      ref,
      confidence: HeatTreatmentConfidence.Fitted,
      message: `model=${modelId}`,
      measuredNearby: null,
    };
  }

  static correlationRef(correlation: SolutionPropertyCorrelation): string | undefined {
    const basis = correlation.basis;
    return 'ref' in basis ? basis.ref : undefined;
  }
}
