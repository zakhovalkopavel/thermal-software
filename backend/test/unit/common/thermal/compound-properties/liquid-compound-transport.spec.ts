/**
 * Liquid transport CompoundValue: μ, λ, ρ, Cp for HTC / fluid APIs.
 */

import { CompoundLiquidBounds } from '../../../../../src/common/thermal/utils/compound-data/compound-liquid-bounds';
import { CompoundLiquidValue } from '../../../../../src/common/thermal/utils/compound-data/compound-liquid-value';
import { CompoundPropertyResolver } from '../../../../../src/common/thermal/utils/compound-properties/compound-property-resolver';
import { STANDARD_CONDITIONS } from '../../../../../src/common/thermal/constants/standard-conditions.constants';

const T_WATER_K = 298.15;

describe('liquid compound transport', () => {
  it('builds water with liquid μ, λ, ρ and Cp', () => {
    const liquid = CompoundLiquidValue.forTransport('water');
    expect(liquid.viscosity?.values.length).toBeGreaterThan(0);
    expect(liquid.thermalConductivity?.values.length).toBeGreaterThan(0);
    expect(liquid.density?.values.length).toBeGreaterThan(0);
    expect(liquid.heatCapacity?.values.length).toBeGreaterThan(0);

    const resolver = new CompoundPropertyResolver(liquid);
    const rho = resolver.density(T_WATER_K);
    const mu = resolver.viscosity(T_WATER_K);
    const lambda = resolver.thermalConductivity(T_WATER_K);
    const Cp = resolver.heatCapacity(T_WATER_K);

    expect(rho).toBeGreaterThan(990);
    expect(rho).toBeLessThan(1010);
    expect(mu).toBeGreaterThan(5e-4);
    expect(mu).toBeLessThan(2e-3);
    expect(lambda).toBeGreaterThan(0.5);
    expect(lambda).toBeLessThan(0.7);
    expect(Cp).toBeGreaterThan(70);
    expect(Cp).toBeLessThan(90);
  });

  it('reports liquid bounds for water as capable', () => {
    const bounds = CompoundLiquidBounds.forCompound('water', STANDARD_CONDITIONS.PRESSURE_PA);
    expect(bounds.capable).toBe(true);
    expect(bounds.Tmin_K).toBeGreaterThan(250);
    expect(bounds.Tmax_K).toBeGreaterThan(350);
    expect(bounds.Tmax_K!).toBeLessThan(bounds.Tmin_K! + 200);
  });

  it('throws when no liquid Cp/μ/λ/ρ exist', () => {
    expect(() => CompoundLiquidValue.forTransport('limestone')).toThrow(/liquid/);
  });

  it('exposes partial liquid data for KCl (no liquid λ) and marks bounds capable', () => {
    const liquid = CompoundLiquidValue.forTransport('potassium_chloride');
    expect(liquid.heatCapacity?.values.length).toBeGreaterThan(0);
    expect(liquid.viscosity?.values.length).toBeGreaterThan(0);
    expect(liquid.density?.values.length).toBeGreaterThan(0);
    expect(liquid.thermalConductivity).toBeUndefined();

    const bounds = CompoundLiquidBounds.forCompound(
      'potassium_chloride',
      STANDARD_CONDITIONS.PRESSURE_PA,
    );
    expect(bounds.capable).toBe(true);
    expect(bounds.Tmin_K).not.toBeNull();
    expect(bounds.Tmax_K).not.toBeNull();
    expect(bounds.Tmin_K!).toBeLessThanOrEqual(bounds.Tmax_K!);
    expect(bounds.message).toMatch(/Partial liquid/i);
  });

  it('uses [Tm, Tb] for NaCl liquid (not narrow equation overlap)', () => {
    const bounds = CompoundLiquidBounds.forCompound(
      'sodium_chloride',
      STANDARD_CONDITIONS.PRESSURE_PA,
    );
    expect(bounds.capable).toBe(true);
    expect(bounds.meltingPoint_K!).toBeGreaterThan(1070);
    expect(bounds.meltingPoint_K!).toBeLessThan(1080);
    expect(bounds.Tmin_K).toBe(bounds.meltingPoint_K);
    expect(bounds.boilingPointSource).toBe('vaporPressure');
    expect(bounds.boilingPoint_K!).toBeGreaterThan(1700);
    expect(bounds.Tmax_K).toBe(bounds.boilingPoint_K);
    expect(bounds.Tmax_K! - bounds.Tmin_K!).toBeGreaterThan(500);
  });

  it('narrows NaCl liquid Tmax when P is below 1 atm', () => {
    const atOne = CompoundLiquidBounds.forCompound(
      'sodium_chloride',
      STANDARD_CONDITIONS.PRESSURE_PA,
    );
    const atHalf = CompoundLiquidBounds.forCompound('sodium_chloride', 50662.5);
    expect(atHalf.Tmax_K!).toBeLessThan(atOne.Tmax_K!);
    expect(atHalf.Tmin_K).toBe(atOne.Tmin_K);
  });

  it('does not offer a CO₂ liquid window at 1 atm (sublimes; Tb ≤ Tm)', () => {
    const bounds = CompoundLiquidBounds.forCompound(
      'carbon_dioxide',
      STANDARD_CONDITIONS.PRESSURE_PA,
    );
    expect(bounds.capable).toBe(false);
    expect(bounds.Tmin_K).toBeNull();
    expect(bounds.Tmax_K).toBeNull();
    expect(bounds.message).toMatch(/sublimes/i);
  });

  it('offers a CO₂ liquid window above the triple-point pressure', () => {
    // CO₂ triple point ≈ 5.18 bar; 10 bar must open a real [Tm, Tb] liquid span.
    const bounds = CompoundLiquidBounds.forCompound('carbon_dioxide', 1e6);
    expect(bounds.capable).toBe(true);
    expect(bounds.Tmin_K).not.toBeNull();
    expect(bounds.Tmax_K).not.toBeNull();
    expect(bounds.Tmin_K!).toBeLessThan(bounds.Tmax_K!);
    expect(bounds.Tmax_K! - bounds.Tmin_K!).toBeGreaterThan(5);
  });
});


