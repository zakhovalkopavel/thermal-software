export const HTC_UI = {
  tabParam: 'tab',
  /** `fluid` value that tells the backend to use `composition`. */
  gasMixFluid: 'gas_mix',
  /** Named-fluid default; "air" fails in the dimensionless endpoint (no Sutherland parameters). */
  defaultNamedFluid: 'N2',
  defaultPressurePa: 101325,
  massPercentPerFraction: 100,
  solutionSweepPoints: 11,
  solutionBath_K: 293.15,
  solutionSurface_K: 313.15,
  solutionPlateHeight_m: 0.4,
  solutionSweepDeltaT_K: 20,
  solutionSweepSurfaceGap_K: 1,
  solutionSweepMinT_K: 274.15,
  solutionSweepMassFrom: 0.02,
  solutionSweepMassToMax: 0.3,
  solutionSweepMassPad: 0.15,
  solutionPartShapes: [
    { value: 'slab', label: 'Slab' },
    { value: 'cylinder', label: 'Cylinder' },
    { value: 'sphere', label: 'Sphere' },
    { value: 'cylinder-z-eq-d', label: 'Cylinder, Z = D' },
    { value: 'cube', label: 'Cube' },
  ],
  sweep: { minPoints: 2, maxPoints: 25, defaultFrom_m_s: 0.5, defaultTo_m_s: 20, defaultPoints: 20 },
  correlationTableMaxHeight: 360,
} as const;
