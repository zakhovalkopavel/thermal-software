import { NakamotoFluorideRemap } from '../../../../src/modules/refractory/utils/nakamoto-fluoride-remap';
import { molarMassGramsPerMol } from '../../../../src/common/chemistry';

describe('NakamotoFluorideRemap', () => {
  it('leaves CaF₂-only compositions unchanged (no exchange)', () => {
    const r = NakamotoFluorideRemap.remapToOxideCaF2Basis({
      SiO2: 40, CaO: 40, CaF2: 20,
    });
    expect(r.exchanged).toBe(false);
    expect(r.composition_wt_pct['CaF2']).toBeCloseTo(20, 5);
    expect(r.composition_wt_pct['NaF'] ?? 0).toBe(0);
  });

  it('exchanges 2 NaF + CaO → Na₂O + CaF₂', () => {
    // 2 mol NaF + 1 mol CaO + 1 mol SiO2
    const nNaF = 2;
    const nCaO = 1;
    const nSi = 1;
    const wNaF = nNaF * molarMassGramsPerMol('NaF');
    const wCaO = nCaO * molarMassGramsPerMol('CaO');
    const wSi = nSi * molarMassGramsPerMol('SiO2');
    const sum = wNaF + wCaO + wSi;
    const r = NakamotoFluorideRemap.remapToOxideCaF2Basis({
      NaF: (wNaF / sum) * 100,
      CaO: (wCaO / sum) * 100,
      SiO2: (wSi / sum) * 100,
    });
    expect(r.exchanged).toBe(true);
    expect(r.exchangeFraction).toBe(1);
    expect(r.composition_wt_pct['NaF'] ?? 0).toBe(0);
    // Products: 1 Na2O + 1 CaF2 + 1 SiO2
    const mNa2O = molarMassGramsPerMol('Na2O');
    const mCaF2 = molarMassGramsPerMol('CaF2');
    const mSi = molarMassGramsPerMol('SiO2');
    const pSum = mNa2O + mCaF2 + mSi;
    expect(r.composition_wt_pct['Na2O']).toBeCloseTo((mNa2O / pSum) * 100, 3);
    expect(r.composition_wt_pct['CaF2']).toBeCloseTo((mCaF2 / pSum) * 100, 3);
    expect(r.composition_wt_pct['CaO'] ?? 0).toBe(0);
  });

  it('counts NaF fluorine in CaF₂-equivalent mole fraction', () => {
    // 1 mol NaF + 1 mol SiO2 → CaF2 eq = 0.5 / 2 = 0.25
    const wNaF = molarMassGramsPerMol('NaF');
    const wSi = molarMassGramsPerMol('SiO2');
    const eq = NakamotoFluorideRemap.equivalentCaF2MoleFraction({
      NaF: (wNaF / (wNaF + wSi)) * 100,
      SiO2: (wSi / (wNaF + wSi)) * 100,
    });
    expect(eq).toBeCloseTo(0.25, 5);
  });

  it('scales exchange when CaO is insufficient', () => {
    const r = NakamotoFluorideRemap.remapToOxideCaF2Basis({
      SiO2: 50, CaO: 5, NaF: 45,
    });
    expect(r.exchanged).toBe(true);
    expect(r.exchangeFraction).toBeLessThan(1);
    expect(r.residualFluorides).toContain('NaF');
  });
});
