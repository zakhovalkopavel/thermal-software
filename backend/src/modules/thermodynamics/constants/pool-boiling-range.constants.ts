/**
 * Nucleate pool-boiling range against the critical heat flux.
 * Rohsenow Auto flux is compared with `ChfService` at the same pressure and subcooling.
 */
export const POOL_BOILING_RANGE = {
  pastCriticalFlux:
    'Nucleate heat flux exceeds the critical heat flux at this surface temperature.',
  /** Probe superheat [K] used when the stated wall is not above \(T_\mathrm{sat}\). */
  chfProbeSuperheat_K: 1,
  /** Rohsenow flux exponent in \(q \propto \Delta T^{n}\). */
  rohsenowFluxExponent: 3,
} as const;
