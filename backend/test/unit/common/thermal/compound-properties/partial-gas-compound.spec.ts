/**
 * Partial gas CompoundValue: μ-only (or Cp-only) catalogue compounds remain calculable.
 */

import { STANDARD_CONDITIONS } from '../../../../../src/common/thermal/constants/standard-conditions.constants';
import { CompoundGasBounds } from '../../../../../src/common/thermal/utils/compound-data/compound-gas-bounds';
import { CompoundValueBuilder } from '../../../../../src/common/thermal/utils/compound-data/compound-value-builder';
import { CompoundLiquidBounds } from '../../../../../src/common/thermal/utils/compound-data/compound-liquid-bounds';
import { CompoundLiquidValue } from '../../../../../src/common/thermal/utils/compound-data/compound-liquid-value';
import { CompoundPropertyResolver } from '../../../../../src/common/thermal/utils/compound-properties/compound-property-resolver';

describe('partial gas compound value', () => {
  it('builds ammonium carbamate with gas μ only (no λ / Cp)', () => {
    const gas = CompoundValueBuilder.fromId('ammonium_carbamate');
    expect(gas.viscosity?.values.length).toBeGreaterThan(0);
    expect(gas.thermalConductivity).toBeUndefined();
    expect(gas.heatCapacity).toBeUndefined();
    expect(gas.nasa7Key).toBeUndefined();
    expect(gas.nasa9Key).toBeUndefined();

    const mu = new CompoundPropertyResolver(gas).viscosity(400);
    expect(mu).toBeGreaterThan(0);
    expect(Number.isFinite(mu)).toBe(true);

    const bounds = CompoundGasBounds.forCompound(
      'ammonium_carbamate',
      STANDARD_CONDITIONS.PRESSURE_PA,
    );
    expect(bounds.capable).toBe(true);
    expect(bounds.message).toMatch(/Partial gas/i);
  });

  it('builds ammonium carbamate liquid with μ / λ and no Cp', () => {
    const liquid = CompoundLiquidValue.forTransport('ammonium_carbamate');
    expect(liquid.viscosity?.values.length).toBeGreaterThan(0);
    expect(liquid.thermalConductivity?.values.length).toBeGreaterThan(0);
    expect(liquid.heatCapacity).toBeUndefined();
    expect(liquid.density).toBeUndefined();

    const resolver = new CompoundPropertyResolver(liquid);
    expect(resolver.viscosity(350)).toBeGreaterThan(0);
    expect(resolver.thermalConductivity(350)).toBeGreaterThan(0);

    const bounds = CompoundLiquidBounds.forCompound(
      'ammonium_carbamate',
      STANDARD_CONDITIONS.PRESSURE_PA,
    );
    expect(bounds.capable).toBe(true);
    expect(bounds.message).toMatch(/Partial liquid/i);
  });

  it('builds isopropyl nitrate with gas Cp only', () => {
    const gas = CompoundValueBuilder.fromId('isopropyl_nitrate');
    expect(gas.heatCapacity?.values.length).toBeGreaterThan(0);
    expect(gas.viscosity).toBeUndefined();
    expect(gas.thermalConductivity).toBeUndefined();
    expect(new CompoundPropertyResolver(gas).heatCapacity(400)).toBeGreaterThan(0);
  });
});
