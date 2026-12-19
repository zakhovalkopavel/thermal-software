import { HeatTreatmentGapPriority } from '../enums/heat-treatment-gap-priority.enum';
import { HeatTreatmentGap } from '../types/heat-treatment-gap.type';

/**
 * Gaps G1–G10 seeded from docs/plans/HEAT_TREATMENT_DATA.md §2.2.
 * Planning metadata only — not measured property values.
 */
export const HEAT_TREATMENT_GAPS: readonly HeatTreatmentGap[] = [
  {
    id: 'G1',
    title: 'CaCl₂ and LiCl Conde formulas not extracted',
    whyItMatters: 'only primary source at high concentration',
    closingAction: 'read the formulas on the page images (pick list A1)',
    priority: HeatTreatmentGapPriority.High,
    status: 'closed',
  },
  {
    id: 'G2',
    title: 'MgCl₂ solubility above 116.7 °C and boiling above ≈ 125 °C',
    whyItMatters: 'saturation at the boiling temperature; solution boiling point T_S',
    closingAction: 'digitise the MgCl₂ diagram (A3) and cross-check with A4',
    priority: HeatTreatmentGapPriority.High,
    status: 'open',
  },
  {
    id: 'G3',
    title: 'Boiling point versus pressure and saturated concentration',
    whyItMatters: 'water under pressure; near-saturation CaCl₂ crystallises at low pressure',
    closingAction: 'dataset solution-phase-equilibrium + SOLUTION_PROPERTY_ALGORITHM §5',
    priority: HeatTreatmentGapPriority.High,
    status: 'open',
  },
  {
    id: 'G4',
    title: 'Nitrates and nitrites almost no data',
    whyItMatters:
      'solution registry includes nitrates and nitrites of Na, K, Ca, Mg; almost no sourced data yet',
    closingAction: 'acquire pick-list U7, U8',
    priority: HeatTreatmentGapPriority.Medium,
    status: 'open',
  },
  {
    id: 'G5',
    title: 'Conductivity and surface tension up to saturation and above 100 °C',
    whyItMatters: 'open transport-property risk for quench HTC',
    closingAction: 'handbook tables, Conde, Melinder (U4, U5, U11); store ranges with each fit',
    priority: HeatTreatmentGapPriority.High,
    status: 'open',
  },
  {
    id: 'G6',
    title: 'Boiling-model constants missing',
    whyItMatters: 'nucleate-boiling HTC cannot be computed without sourced constants',
    closingAction: 'Kutateladze and Mikheev boiling chapters (B1, B2); confirm in originals (U9)',
    priority: HeatTreatmentGapPriority.High,
    status: 'closed',
  },
  {
    id: 'G7',
    title: 'Kobasko parameters only as printed tables/plots',
    whyItMatters: 'needed for ϑ_I, ϑ_II, τ_nb and the boiling window',
    closingAction:
      'Ω(Bi), k_F, HTC tables, B7 q_cr1, and B8 Table V Ms vs carbon promoted',
    priority: HeatTreatmentGapPriority.High,
    status: 'closed',
  },
  {
    id: 'G8',
    title: 'Optimal concentration evidenced only for low concentrations',
    whyItMatters: 'film-boiling suppression at 20–26 % NaCl or 40 % CaCl₂ is extrapolation',
    closingAction: 'flag extrapolated outside documented range; look for more experiments',
    priority: HeatTreatmentGapPriority.Medium,
    status: 'open',
  },
  {
    id: 'G9',
    title: 'No cooling curves at high salt concentration',
    whyItMatters: 'HTC reconstruction has little to start from',
    closingAction: 'digitise B10–B13; ISO 9950 / ASTM D6200 conditions (U10)',
    priority: HeatTreatmentGapPriority.Medium,
    status: 'open',
  },
  {
    id: 'G10',
    title: 'LiCl covered by sources but outside the solution registry',
    whyItMatters: 'Conde and optimum-concentration plot exist; registry is Na/K/Ca/Mg families only',
    closingAction: 'decision whether to add LiCl to SOLUTION_REGISTRY',
    priority: HeatTreatmentGapPriority.Medium,
    status: 'open',
  },
];
