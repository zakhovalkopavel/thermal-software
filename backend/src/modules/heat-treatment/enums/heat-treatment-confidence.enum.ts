/**
 * Provenance confidence for every stored heat-treatment value.
 * There is no `legacy` level — see docs/plans/HEAT_TREATMENT_DATA.md §3.
 */
export enum HeatTreatmentConfidence {
  Measured = 'measured',
  Digitised = 'digitised',
  Fitted = 'fitted',
  Inferred = 'inferred',
}
