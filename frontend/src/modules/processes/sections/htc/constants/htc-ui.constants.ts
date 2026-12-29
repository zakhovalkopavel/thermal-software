export const HTC_UI = {
  tabParam: 'tab',
  /** `fluid` value that tells the backend to use `composition`. */
  gasMixFluid: 'gas_mix',
  /** Named-fluid default; "air" fails in the dimensionless endpoint (no Sutherland parameters). */
  defaultNamedFluid: 'N2',
  defaultPressurePa: 101325,
  defaultTemperatureUnit: 'K' as const,
  defaultPressureUnit: 'Pa' as const,
  temperatureDisplayDecimals: 6,
  regimeHintDebounce_ms: 400,
  massPercentPerFraction: 100,
  solutionSweepPoints: 11,
  solutionBath_K: 293.15,
  solutionSurface_K: 313.15,
  solutionPlateHeight_m: 0.4,
  solutionSweepDeltaT_K: 20,
  solutionSweepSurfaceGap_K: 1,
  solutionSweepMinT_K: 274.15,
  /** Comparison slack on the liquid window [K]; covers 373.15 K versus water Tb at 1 atm. */
  liquidWindowSlack_K: 0.05,
  /** Cap on 1-unit steps when an autoselect integer must stay inside a liquid window. */
  autoselectSnapMaxSteps: 200,
  temperatureSweepDeltaT_K: 20,
  solutionSweepMassFrom: 0.02,
  solutionSweepMassToMax: 0.3,
  solutionSweepMassPad: 0.15,
  sweep: { minPoints: 2, maxPoints: 25, defaultFrom_m_s: 0.5, defaultTo_m_s: 20, defaultPoints: 20 },
  correlationTableMaxHeight: 360,
  /** Medium-agnostic velocity wording for gas, mixture, liquid, and solution. */
  flowVelocityLabel: 'Flow velocity',
  /** Carbajo γ for a smooth fully wetted wall. */
  carbajoSmoothGamma: 1,
  carbajoGammaMin: 1,
  flowVelocityChartTitle: 'Heat-transfer coefficient vs flow velocity',
  fluidizedParticleDiameter_m: 0.001,
  /** Fluidized-bed particle diameter is stored in metres and shown in micrometres. */
  micrometresPerMetre: 1_000_000,
  /** Named gas on the fluidized-bed tab. */
  fluidizedNamedFluid: 'air',
  /** Half-width of the default bath-temperature chart range of a fluidized bed [K]. */
  fluidizedSweepDeltaT_K: 400,
  /** Lowest default bath temperature of a fluidized-bed chart [K]. */
  fluidizedSweepMinT_K: 293,
  fluidizedTemperatureChartPoints: 20,
  bathTemperatureLabel: 'Bath temperature',
  /** Superficial velocity [m/s] that fluidizes 1 mm SiC, alumina and quartz in air. */
  fluidizedVelocity_m_s: 1.2,
  /** Superficial velocity [m/s] that fluidizes 1 mm SiC, alumina and quartz in water. */
  fluidizedLiquidVelocity_m_s: 0.05,
} as const;
