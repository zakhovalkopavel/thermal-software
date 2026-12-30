/** Skip reasons returned when gas radiation cannot be added to convection HTC. */
export const GAS_RADIATION_HTC = {
  skipNonRadiating: 'Named gas has no H2O or CO2 radiating fraction.',
  skipMissingEmissivity: 'Surface emissivity is missing; radiation skipped.',
  skipMissingBeamLength: 'Mean beam length is missing; radiation skipped.',
  skipMissingSurfaceTemperature: 'Surface temperature is missing; radiation skipped.',
  skipNotGas: 'Radiation split applies to gas and gas mixtures only.',
  hottelVolumeAreaFactor: 3.6,
} as const;
