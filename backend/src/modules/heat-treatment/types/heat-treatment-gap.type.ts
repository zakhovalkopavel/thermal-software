import { HeatTreatmentGapPriority } from '../enums/heat-treatment-gap-priority.enum';

/**
 * Seeded gap from HEAT_TREATMENT_DATA.md §2.2 (G1–G10).
 * Not a measured property value — planning metadata for the gap report.
 */
export type HeatTreatmentGap = {
  id: string;
  title: string;
  whyItMatters: string;
  closingAction: string;
  priority: HeatTreatmentGapPriority;
  status: 'open' | 'partial' | 'closed';
};
