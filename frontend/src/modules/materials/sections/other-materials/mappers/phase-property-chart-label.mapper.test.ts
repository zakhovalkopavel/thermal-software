import { describe, expect, it } from 'vitest';
import { PHASE_PROPERTIES } from '../constants/phase-properties.constants';
import { toPhasePropertyChartLabel } from './phase-property-chart-label.mapper';

describe('toPhasePropertyChartLabel', () => {
  it('writes subscripts for the chart and leaves plain symbols unchanged', () => {
    const liquid = Object.fromEntries(PHASE_PROPERTIES.liquid.map((property) => [property.key, property]));
    expect(toPhasePropertyChartLabel(liquid.Cp_J_kgK)).toBe('Cₚ');
    expect(toPhasePropertyChartLabel(liquid.vaporPressure_Pa)).toBe('Pₛₐₜ');
    expect(toPhasePropertyChartLabel(liquid.enthalpyVaporization_J_mol)).toBe('ΔHᵥₐₚ');
    expect(toPhasePropertyChartLabel(liquid.rho_kg_m3)).toBe('ρ');
  });
});
