/**
 * Viscosity constitutive-equation family used by a published model.
 */
export enum ViscosityModelType {
  ARRHENIUS       = 'ARRHENIUS',
  /** Iida literature form: η = A(T)·η₀·exp(E(T)/Bi*). */
  WEYMANN_FRENKEL = 'WEYMANN_FRENKEL',
  /** Modified Arrhenius: η = A·T·exp(E/RT). Used by Nakamoto 2007. */
  ARRHENIUS_T     = 'ARRHENIUS_T',
  VFT             = 'VFT',
}
