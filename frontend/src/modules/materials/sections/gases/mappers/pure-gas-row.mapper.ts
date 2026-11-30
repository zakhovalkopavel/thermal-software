import type { FluidCpResult } from '../types/fluid-cp-result.type';
import type { PureGasPropertyRow } from '../types/pure-gas-property-row.type';
import type { ScalarDimensionlessResult } from '../types/scalar-dimensionless-result.type';

function finite(value: number | null | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** Cp endpoint (Cp, Cv, γ, M) + Prandtl endpoint (Pr and the resolved ρ, μ, ν, λ) → one row; missing / non-finite parts stay undefined. */
export function toPureGasRow(
  gas: string,
  T_K: number,
  cp: FluidCpResult | undefined,
  prandtl: ScalarDimensionlessResult | undefined,
  errors: unknown[],
): PureGasPropertyRow {
  const fluid = prandtl?.resolvedFluid;
  return {
    gas,
    T_K,
    Cp_J_kgK: finite(cp?.Cp_J_kgK) ?? finite(fluid?.Cp_J_kgK),
    Cv_J_kgK: finite(cp?.Cv_J_kgK),
    gamma: finite(cp?.gamma),
    molecularWeight_kg_mol: finite(cp?.molecularWeight_kg_mol),
    mu_Pa_s: finite(fluid?.mu_Pa_s),
    nu_m2s: finite(fluid?.nu_m2s),
    rho_kg_m3: finite(fluid?.rho_kg_m3),
    lambda_WmK: finite(fluid?.lambda),
    Pr: finite(prandtl?.value),
    errors,
  };
}
