import type { MaterialPhase } from '../../../types/material-phase.type';
import type { PhaseProperty } from '../types/phase-property.type';

/** Calculated properties that exist for each state, in display order. */
export const PHASE_PROPERTIES: Record<MaterialPhase, readonly PhaseProperty[]> = {
  gas: [
    { key: 'Cp_J_kgK', symbol: 'C', subscript: 'p', unit: 'J/(kg·K)', axis: 'linear' },
    { key: 'Cv_J_kgK', symbol: 'C', subscript: 'v', unit: 'J/(kg·K)', axis: 'linear' },
    { key: 'gamma', symbol: 'γ', unit: '–', axis: 'linear' },
    { key: 'rho_kg_m3', symbol: 'ρ', unit: 'kg/m³', axis: 'logarithmic' },
    { key: 'mu_Pa_s', symbol: 'μ', unit: 'Pa·s', axis: 'linear' },
    { key: 'nu_m2s', symbol: 'ν', unit: 'm²/s', axis: 'logarithmic' },
    { key: 'lambda_WmK', symbol: 'λ', unit: 'W/(m·K)', axis: 'linear' },
    { key: 'a_m2s', symbol: 'a', unit: 'm²/s', axis: 'logarithmic' },
    { key: 'Pr', symbol: 'P', subscript: 'r', unit: '–', axis: 'linear' },
    { key: 'H_J_mol', symbol: 'H', unit: 'J/mol', axis: 'linear' },
    { key: 'S_J_molK', symbol: 'S', unit: 'J/(mol·K)', axis: 'linear' },
    { key: 'G_J_mol', symbol: 'G', unit: 'J/mol', axis: 'linear' },
  ],
  liquid: [
    { key: 'Cp_J_kgK', symbol: 'C', subscript: 'p', unit: 'J/(kg·K)', axis: 'linear' },
    { key: 'rho_kg_m3', symbol: 'ρ', unit: 'kg/m³', axis: 'linear' },
    { key: 'mu_Pa_s', symbol: 'μ', unit: 'Pa·s', axis: 'logarithmic' },
    { key: 'nu_m2s', symbol: 'ν', unit: 'm²/s', axis: 'logarithmic' },
    { key: 'lambda_WmK', symbol: 'λ', unit: 'W/(m·K)', axis: 'linear' },
    { key: 'a_m2s', symbol: 'a', unit: 'm²/s', axis: 'linear' },
    { key: 'Pr', symbol: 'P', subscript: 'r', unit: '–', axis: 'logarithmic' },
    { key: 'sigma_N_m', symbol: 'σ', name: 'surface tension', unit: 'N/m', axis: 'linear' },
    { key: 'enthalpyVaporization_J_mol', symbol: 'ΔH', subscript: 'vap', unit: 'J/mol', axis: 'linear' },
    { key: 'vaporPressure_Pa', symbol: 'P', subscript: 'sat', quantity: 'pressure', axis: 'logarithmic' },
    { key: 'waterSolubility', symbol: 'w', name: 'solubility in water', unit: 'kg/kg', axis: 'logarithmic' },
    { key: 'H_J_mol', symbol: 'H', unit: 'J/mol', axis: 'linear' },
    { key: 'S_J_molK', symbol: 'S', unit: 'J/(mol·K)', axis: 'linear' },
    { key: 'G_J_mol', symbol: 'G', unit: 'J/mol', axis: 'linear' },
  ],
  solid: [
    { key: 'Cp_J_kgK', symbol: 'C', subscript: 'p', unit: 'J/(kg·K)', axis: 'linear' },
    { key: 'lambda_WmK', symbol: 'λ', unit: 'W/(m·K)', axis: 'linear' },
    { key: 'a_m2s', symbol: 'a', unit: 'm²/s', axis: 'linear' },
    { key: 'H_J_mol', symbol: 'H', unit: 'J/mol', axis: 'linear' },
    { key: 'S_J_molK', symbol: 'S', unit: 'J/(mol·K)', axis: 'linear' },
    { key: 'G_J_mol', symbol: 'G', unit: 'J/mol', axis: 'linear' },
  ],
};
