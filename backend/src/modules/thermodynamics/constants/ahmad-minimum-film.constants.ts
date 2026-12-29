/**
 * Ahmad 2024 minimum-film coefficients for saturated pool boiling of cryogens.
 * AhmadMeyerHartwigMudawar2024 eqs. (3)–(8), printed pages 19 and 21–22.
 */
export const AHMAD_MINIMUM_FILM = {
  intercept: -9.1,
  slope: 12,
  inertiaExponent: 0.025,
  oxidizedTemperatureFactor: 2.3,
  coatedTemperatureOffset_m: 1.2999e-6,
  coatedTemperatureThicknessExponent: 0.042,
  coatedTemperatureConductivityScale: 0.06,
  coatedTemperatureConductivityExponent: 0.247,
  coatedTemperatureAngleOffset: 0.2,
  coatedTemperatureAngleExponent: 0.012,
  fluxPrefactor: 0.043,
  fluxGroupExponent: 0.567,
  fluxSuperheatIntercept: -0.107,
  fluxSuperheatSlope: 0.38,
  fluxSuperheatExponent: 0.39,
  fluxBracketExponent: 3.094,
  oxidizedFluxFactor: 2.18,
  coatedFluxOffset_m: 1.28e-6,
  coatedFluxThicknessExponent: 0.1,
  coatedFluxConductivityScale: 0.132,
  coatedFluxConductivityExponent: 0.43,
  coatedFluxAngleOffset: 0.05,
  coatedFluxAngleExponent: 0.07,
  cleanFactor: 1,
} as const;
