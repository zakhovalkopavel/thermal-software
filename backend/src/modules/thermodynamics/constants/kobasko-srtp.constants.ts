/**
 * Kobasko self-regulated transient nucleate boiling.
 * Superheat prefactor 0.293 is the printed water value at normal pressure.
 * β follows `Kobasko2020Accuracy` eq. (6).
 */
export const KOBASKO_SRTP = {
  /** Printed water superheat prefactor \(1/\beta\) at normal pressure. */
  waterPrefactor: 0.293,
  /** Superheat exponent in \(\vartheta = (1/\beta)\, q^{0.3}\). */
  superheatExponent: 0.3,
  /** Surface-flux factor in \(q = 2\lambda(\vartheta_o - \vartheta_I)/R\). */
  wallFluxFactor: 2,
  /** Tolubinsky Nusselt prefactor inside β. */
  tolubinskyPrefactor: 75,
  densityExponent: 0.5,
  growthExponent: 0.7,
  prandtlExponent: 0.2,
  /** Printed water bubble growth rate W'' [m/s]. */
  waterGrowth_m_s: 0.155,
  /** Kobasko quench start \(T_\mathrm{o}\) [°C] when the request omits \(T_\mathrm{o}\). */
  defaultInitialTemperature_C: 850,
  /** Printed Kobasko specimen radius [m] when geometry \(a\) is not the part radius. */
  defaultPartRadius_m: 0.009,
  /** Wall used for \(\lambda\) when the request omits the surface. */
  defaultSurfaceMaterial: 'aisi_304',
  /** Lower bracket for an implicit superheat [K]. */
  superheatMin_K: 1e-6,
  /** Upper search cap when the implicit superheat has no tighter bound [K]. */
  superheatMax_K: 200,
  /** Coupling of \(\alpha_\mathrm{conv}\) to \(T_\mathrm{II}\) stops below this change [K]. */
  couplingTolerance_K: 0.01,
  couplingMaxIterations: 8,
  /** Probe superheat [K] used to start the \(\alpha_\mathrm{conv}\) iteration. */
  convectionProbeSuperheat_K: 1,
  missingMinimum:
    'Kobasko nucleate-end temperature needs convective HTC and the Tolubinsky prefactor.',
  missingMaximum:
    'Kobasko nucleate-start temperature needs initial temperature, part conductivity and radius.',
} as const;
