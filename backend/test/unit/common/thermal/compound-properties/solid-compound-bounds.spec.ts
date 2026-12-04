/**
 * Solid-phase bounds and optional solid λ on forSolid.
 */

import { CompoundSolidBounds } from '../../../../../src/common/thermal/utils/compound-data/compound-solid-bounds';
import { CompoundValueBuilder } from '../../../../../src/common/thermal/utils/compound-data/compound-value-builder';
import { CompoundPropertyResolver } from '../../../../../src/common/thermal/utils/compound-properties/compound-property-resolver';

const T_SOLID_K = 500;

describe('solid compound bounds', () => {
  it('reports KCl as solid-capable with Tmax from Cp/Tm (not optional λ)', () => {
    const bounds = CompoundSolidBounds.forCompound('potassium_chloride');
    expect(bounds.capable).toBe(true);
    expect(bounds.meltingPoint_K).toBeGreaterThan(900);
    expect(bounds.Tmax_K).not.toBeNull();
    expect(bounds.Tmax_K!).toBeGreaterThan(900);
    expect(bounds.Tmax_K!).toBeLessThanOrEqual(bounds.meltingPoint_K!);
    expect(bounds.Tmin_K == null || bounds.Tmin_K < bounds.Tmax_K!).toBe(true);
  });

  it('builds KCl solid with Cp and published solid λ', () => {
    const solid = CompoundValueBuilder.forSolid('potassium_chloride');
    expect(solid.viscosity).toBeUndefined();
    expect(solid.thermalConductivity?.values.length).toBeGreaterThan(0);

    const resolver = new CompoundPropertyResolver(solid);
    const Cp = resolver.heatCapacity(T_SOLID_K);
    const lambda = resolver.thermalConductivity(T_SOLID_K);
    expect(Cp).toBeGreaterThan(40);
    expect(Cp).toBeLessThan(80);
    expect(lambda).toBeGreaterThan(0);
    expect(lambda).toBeLessThan(20);
  });

  it('leaves λ absent for aluminium oxide (Cp-only solid)', () => {
    const solid = CompoundValueBuilder.forSolid('aluminium_oxide');
    expect(solid.thermalConductivity).toBeUndefined();
  });

  it('uses […, Tm] for NaCl solid', () => {
    const bounds = CompoundSolidBounds.forCompound('sodium_chloride');
    expect(bounds.capable).toBe(true);
    expect(bounds.meltingPoint_K!).toBeGreaterThan(1070);
    expect(bounds.Tmax_K).toBe(bounds.meltingPoint_K);
    expect(bounds.Tmin_K!).toBeLessThan(300);
    expect(bounds.Tmin_K!).toBeLessThan(bounds.Tmax_K!);
  });
});

