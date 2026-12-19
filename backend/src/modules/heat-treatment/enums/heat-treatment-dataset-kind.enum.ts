/**
 * Registered heat-treatment dataset kinds (format ids).
 * See docs/plans/HEAT_TREATMENT_DATA.md §5.
 */
export enum HeatTreatmentDatasetKind {
  QuenchCoolingCurve = 'quench-cooling-curve',
  QuenchHtcProfile = 'quench-htc-profile',
  WaterSaltSolution = 'water-salt-solution',
  CctDiagram = 'cct-diagram',
  SolutionPhaseEquilibrium = 'solution-phase-equilibrium',
  QuenchantModelParameter = 'quenchant-model-parameter',
  QuenchCoolingTimeTable = 'quench-cooling-time-table',
  SolutionPropertyCorrelation = 'solution-property-correlation',
  SolutionCompound = 'solution-compound',
  SolutionDensityDataset = 'solution-density-dataset',
  SolutionConductivityModel = 'solution-conductivity-model',
  SolutionSurfaceTensionModel = 'solution-surface-tension-model',
  Index = 'heat-treatment-index',
}
