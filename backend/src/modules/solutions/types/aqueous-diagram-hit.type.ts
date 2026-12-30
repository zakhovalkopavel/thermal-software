import { HeatTreatmentConfidence } from '../../heat-treatment/enums/heat-treatment-confidence.enum';

/** A successful diagram inversion or evaluation with handbook provenance. */
export type AqueousDiagramHit = {
  value: number;
  unit: string;
  ref: string;
  page?: number;
  figure?: string;
  confidence: HeatTreatmentConfidence;
  message?: string;
};
