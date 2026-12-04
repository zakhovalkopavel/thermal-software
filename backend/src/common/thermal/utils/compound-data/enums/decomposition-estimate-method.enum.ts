/** How `properties.estimatedDecompositionTemperature` was obtained (offline writer). */
export enum DecompositionEstimateMethod {
  /** NSRDS-21 preferred Arrhenius → T at isokinetic k. */
  Nsrds21Arrhenius = 'nsrds21Arrhenius',
  /** Stern salt equilibrium P(T) = P*. */
  SternEquilibrium = 'sternEquilibrium',
  /** Published GC/QSPR Td model (optional later). */
  GroupContribution = 'groupContribution',
}
