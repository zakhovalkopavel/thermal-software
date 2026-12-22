/**
 * Volumetric expansion from density at fixed mass fraction:
 * β = −(1/ρ) (∂ρ/∂T)_w, with ∂ρ/∂T from a caller-supplied central difference.
 */
export function densityExpansion(
  rho: number,
  rhoPlus: number,
  rhoMinus: number,
  deltaT_K: number,
): number | undefined {
  if (!(rho > 0) || !(deltaT_K > 0)) return undefined;
  if (!Number.isFinite(rhoPlus) || !Number.isFinite(rhoMinus)) return undefined;
  const dRhoDT = (rhoPlus - rhoMinus) / (2 * deltaT_K);
  const beta = -dRhoDT / rho;
  return Number.isFinite(beta) ? beta : undefined;
}
