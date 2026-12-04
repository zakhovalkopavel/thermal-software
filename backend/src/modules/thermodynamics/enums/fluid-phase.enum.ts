/**
 * Phase for flat fluid property / dimensionless resolution.
 * Default is gas (backward compatible). Liquid uses catalogue liquid transport equations.
 * Solids are not fluids — use /thermodynamics/solid/* instead.
 */
export enum FluidPhase {
  Gas = 'gas',
  Liquid = 'liquid',
}
