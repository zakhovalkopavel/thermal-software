/**
 * Named Kobasko / boiling-window model parameter series.
 * See docs/plans/HEAT_TREATMENT_DATA.md gaps G6–G7 and §5.
 */
export enum QuenchantModelParameterName {
  OmegaBi = 'omega_bi',
  ShapeFactor = 'shape_factor',
  MsCarbon = 'ms_carbon',
  QCr1Concentration = 'q_cr1_concentration',
  HtcBathTemperature = 'htc_bath_temperature',
  HtcRealToEffectiveRatio = 'htc_real_to_effective_ratio',
  NucleateBoilingExponent = 'nucleate_boiling_exponent',
  NucleateBoilingWater = 'nucleate_boiling_water',
  CriticalHeatFluxK = 'critical_heat_flux_k',
  CriticalHeatFluxWaterAtm = 'critical_heat_flux_water_atm',
  FilmBoilingBeta = 'film_boiling_beta',
  FilmBoilingBromley = 'film_boiling_bromley',
  FilmBoilingRadiation = 'film_boiling_radiation',
  BubbleGrowthBeta = 'bubble_growth_beta',
}
