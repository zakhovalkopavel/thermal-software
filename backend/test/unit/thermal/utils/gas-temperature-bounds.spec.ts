import {
  CompoundData,
  CompoundGasBounds,
} from '../../../../src/common/thermal/utils/compound-data';
import { EquationTypeDto } from '../../../../src/common/thermal/dto/equation-type.dto';

describe('gas temperature bounds', () => {
  it('solves water Tb ≈ 373 K at 101325 Pa from vapour pressure', () => {
    const bounds = CompoundGasBounds.forCompound('water', 101325);
    expect(bounds.boilingPointSource).toBe('vaporPressure');
    expect(bounds.Tmin_K).toBeGreaterThan(370);
    expect(bounds.Tmin_K).toBeLessThan(376);
    expect(bounds.Tmax_K).toBeGreaterThan(bounds.Tmin_K!);
  });

  it('accepts registry keys (N2) for bounds lookup', () => {
    const bounds = CompoundGasBounds.forCompound('N2', 101325);
    expect(bounds.formula).toBe('N2');
    expect(bounds.Tmin_K).toBeGreaterThan(70);
    expect(bounds.Tmin_K).toBeLessThan(90);
  });

  it('binary-searches a vapour-pressure equation for Tb(P)', () => {
    const index = CompoundData.loadIndex();
    const meta = index.compounds['water'] ?? index.compounds[index.byCas!['7732-18-5']];
    const doc = CompoundData.loadFile(meta.file);
    const row = doc.entries[meta.entry].equations!.vaporPressure!.liquid!.values[0];
    const entry = CompoundData.toEquationValue(row);
    expect(entry.type).toBe(EquationTypeDto.wagner25);
    const Tb = CompoundGasBounds.boilingTemperatureFromVaporPressure(entry, 101325);
    expect(Tb).not.toBeNull();
    expect(Tb!.T_K).toBeGreaterThan(370);
    expect(Tb!.T_K).toBeLessThan(376);
    expect(Tb!.extrapolated).toBe(false);
  });

  it('uses [Tb, widest ceiling] for NaCl gas at 1 atm from vapour pressure', () => {
    const bounds = CompoundGasBounds.forCompound('sodium_chloride', 101325);
    expect(bounds.capable).toBe(true);
    expect(bounds.boilingPointSource).toBe('vaporPressure');
    expect(bounds.Tmin_K!).toBeGreaterThan(1700);
    expect(bounds.Tmin_K!).toBeLessThan(1750);
    expect(bounds.Tmax_K!).toBeGreaterThan(bounds.Tmin_K!);
    expect(bounds.Tmax_K!).toBeGreaterThanOrEqual(2000);
  });

  it('shifts NaCl Tb with pressure (not the 1 atm normal boiling point)', () => {
    const atHalf = CompoundGasBounds.forCompound('sodium_chloride', 50662.5);
    const atOne = CompoundGasBounds.forCompound('sodium_chloride', 101325);
    const atTwo = CompoundGasBounds.forCompound('sodium_chloride', 202650);
    expect(atHalf.boilingPointSource).toBe('vaporPressure');
    expect(atTwo.boilingPointSource).toBe('vaporPressure');
    expect(atHalf.Tmin_K!).toBeLessThan(atOne.Tmin_K!);
    expect(atTwo.Tmin_K!).toBeGreaterThan(atOne.Tmin_K!);
  });

  it('marks isopropyl nitrate gas-capable from Cp alone (partial gas data)', () => {
    const bounds = CompoundGasBounds.forCompound('isopropyl_nitrate', 101325);
    expect(bounds.capable).toBe(true);
    expect(bounds.message).toMatch(/Partial gas/i);
    expect(bounds.Tmax_K).not.toBeNull();
    expect(bounds.Tmax_K!).toBeLessThanOrEqual(1000);
  });
});



