import { HeatTreatmentDatasetKind } from '../enums/heat-treatment-dataset-kind.enum';

/**
 * Current format versions registered for heat-treatment datasets.
 * Keep in sync with vendor/source-extract FormatRegistry.
 */
export const HEAT_TREATMENT_FORMAT_VERSIONS = {
  [HeatTreatmentDatasetKind.Index]: 1,
  [HeatTreatmentDatasetKind.QuenchCoolingCurve]: 1,
  [HeatTreatmentDatasetKind.QuenchHtcProfile]: 1,
  [HeatTreatmentDatasetKind.WaterSaltSolution]: 1,
  [HeatTreatmentDatasetKind.CctDiagram]: 1,
  [HeatTreatmentDatasetKind.SolutionPhaseEquilibrium]: 1,
  [HeatTreatmentDatasetKind.QuenchantModelParameter]: 1,
  [HeatTreatmentDatasetKind.QuenchCoolingTimeTable]: 1,
  [HeatTreatmentDatasetKind.SolutionPropertyCorrelation]: 1,
  [HeatTreatmentDatasetKind.SolutionCompound]: 1,
  [HeatTreatmentDatasetKind.SolutionDensityDataset]: 1,
  [HeatTreatmentDatasetKind.SolutionConductivityModel]: 1,
  [HeatTreatmentDatasetKind.SolutionSurfaceTensionModel]: 1,
} as const;
