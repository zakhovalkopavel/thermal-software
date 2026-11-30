import { CompoundGasConstants } from '../../../../src/common/thermal/utils/compound-data';

describe('CompoundGasConstants', () => {
  it('returns N2 melting, boiling and Lennard-Jones scalars for registry key', () => {
    const row = CompoundGasConstants.forCompound('N2');
    expect(row.formula).toBe('N2');
    expect(row.molecularWeight_kg_mol).toBeCloseTo(0.028014, 5);
    expect(row.meltingPoint_K).not.toBeNull();
    expect(row.meltingPoint_K!).toBeGreaterThan(50);
    expect(row.meltingPoint_K!).toBeLessThan(80);
    expect(row.normalBoilingPoint_K).not.toBeNull();
    expect(row.normalBoilingPoint_K!).toBeGreaterThan(75);
    expect(row.normalBoilingPoint_K!).toBeLessThan(80);
    expect(row.collisionDiameter_A).not.toBeNull();
    expect(row.collisionDiameter_A!).toBeGreaterThan(3);
    expect(row.collisionDiameter_A!).toBeLessThan(4);
    expect(row.epsilonToKb_K).not.toBeNull();
    expect(row.epsilonToKb_K!).toBeGreaterThan(70);
    expect(row.epsilonToKb_K!).toBeLessThan(150);
  });

  it('returns water Tm near ice point and Tb near 373 K', () => {
    const row = CompoundGasConstants.forCompound('H2O');
    expect(row.meltingPoint_K).not.toBeNull();
    expect(row.meltingPoint_K!).toBeGreaterThan(270);
    expect(row.meltingPoint_K!).toBeLessThan(280);
    expect(row.normalBoilingPoint_K).not.toBeNull();
    expect(row.normalBoilingPoint_K!).toBeGreaterThan(370);
    expect(row.normalBoilingPoint_K!).toBeLessThan(380);
  });

  it('returns air composition scalars without Tm/Tb', () => {
    const row = CompoundGasConstants.forCompound('air');
    expect(row.molecularWeight_kg_mol).toBeGreaterThan(0.028);
    expect(row.collisionDiameter_A).toBeCloseTo(3.6, 1);
    expect(row.epsilonToKb_K).toBeCloseTo(103.3, 0);
    expect(row.meltingPoint_K).toBeNull();
    expect(row.normalBoilingPoint_K).toBeNull();
  });

  it('leaves Lennard-Jones null when unpublished (allene aC3H4)', () => {
    const row = CompoundGasConstants.forCompound('aC3H4');
    expect(row.formula).toMatch(/C3H4/i);
    expect(row.molecularWeight_kg_mol).not.toBeNull();
    expect(row.collisionDiameter_A).toBeNull();
    expect(row.epsilonToKb_K).toBeNull();
  });
});
