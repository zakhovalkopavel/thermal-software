import { SolutionSaltCatalog } from '../../../../src/modules/solutions/utils/solution-salt-catalog';

describe('SolutionSaltCatalog', () => {
  beforeEach(() => {
    SolutionSaltCatalog.resetCache();
  });

  it('lists covered salts and omits the full compound catalogue', () => {
    const salts = SolutionSaltCatalog.list();
    const formulas = salts.map((row) => row.formula);
    expect(formulas).toEqual([...formulas].sort());
    expect(formulas).toContain('NaCl');
    expect(formulas).toContain('CaCl2');
    expect(formulas).toContain('LiCl');
    expect(formulas).toContain('NaF');
    expect(formulas).toContain('NaOH');
    expect(formulas).not.toContain('Sucrose');
    expect(formulas).not.toContain('HCl');
    expect(formulas).not.toContain('CO2');
    expect(formulas).not.toContain('BaCl2-MgCl2');
    expect(formulas).not.toContain('Ag+');
    expect(formulas).not.toContain('CaCl');
    expect(formulas).not.toContain('CH3CH2OH');
    expect(formulas).not.toContain('Lil');
    expect(formulas).not.toContain('NH4)2SO4');
    expect(formulas).toContain('Al(NO3)3');
    expect(formulas).toContain('NH4Cl');
    expect(SolutionSaltCatalog.has('NaCl')).toBe(true);
    expect(SolutionSaltCatalog.has('Sucrose')).toBe(false);
  });

  it('requires method, measured, or confirmed-diagram coverage on every row', () => {
    for (const row of SolutionSaltCatalog.list()) {
      expect(row.hasMeasured || row.models.length > 0).toBe(true);
      expect(row.properties.length).toBeGreaterThan(0);
    }
    expect(SolutionSaltCatalog.list().some((row) => row.models.includes('aqueous-phase-diagram')))
      .toBe(true);
    const nacl = SolutionSaltCatalog.list().find((row) => row.formula === 'NaCl');
    expect(nacl?.hasMeasured).toBe(true);
    expect(nacl?.models.length).toBeGreaterThan(0);
  });
});
