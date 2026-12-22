import { HeatTreatmentConfidence } from '../../heat-treatment/enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';

/** Ready / refused PropertyPrediction builders for diagram and HTC refusals. */
export class SolutionPrediction {
  static ready(
    value: number,
    unit: string,
    extras: {
      ref?: string;
      page?: number;
      confidence?: HeatTreatmentConfidence;
      message?: string;
    } = {},
  ): PropertyPrediction {
    return {
      flag: PropertyRangeFlag.InRange,
      value,
      unit,
      ref: extras.ref,
      page: extras.page,
      confidence: extras.confidence ?? HeatTreatmentConfidence.Fitted,
      message: extras.message,
      measuredNearby: null,
    };
  }

  static refused(
    message: string,
    extras: { ref?: string; page?: number } = {},
  ): PropertyPrediction {
    return {
      flag: PropertyRangeFlag.Refused,
      value: null,
      ref: extras.ref,
      page: extras.page,
      message,
      measuredNearby: null,
    };
  }
}
