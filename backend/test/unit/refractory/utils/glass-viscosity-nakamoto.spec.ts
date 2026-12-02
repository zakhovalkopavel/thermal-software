import { GlassViscosityNakamoto } from '../../../../src/modules/refractory/utils/glass-viscosity-nakamoto';
import { NAKAMOTO_2007 } from '../../../../src/modules/refractory/data/viscosity-parameters.data';
import { PHYSICAL_CONSTANTS } from '../../../../src/common/thermal/constants/physical.constants';

describe('GlassViscosityNakamoto', () => {
  /** Pure SiO₂ → E_V = E, η = A exp(E/RT) */
  it('matches pure-SiO₂ Arrhenius limit', () => {
    const T_C = 1800;
    const T_K = T_C + 273.15;
    const r = GlassViscosityNakamoto.calcNakamotoViscosity({ SiO2: 100 }, T_C);
    expect(r.model).toBe('NAKAMOTO_2007');
    expect(r.alphaWeightedSum).toBe(0);
    expect(r.E_V_J_mol).toBe(NAKAMOTO_2007.E_SiO2_J);
    const expected =
      NAKAMOTO_2007.A *
      Math.exp(NAKAMOTO_2007.E_SiO2_J / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T_K));
    expect(r.viscosity_Pas).toBeCloseTo(expected, 5);
  });

  /** Binary SiO₂–CaO: N_(NBO+FO) = b/(2a+b); α_CaO = 4.00 */
  it('lowers E_V for binary SiO₂–CaO via α_CaO · N_NBO', () => {
    // Exact 60/40 mol% → wt% from M(SiO₂)=60.08, M(CaO)=56.08
    const a = 0.6;
    const b = 0.4;
    const wSi = a * 60.08;
    const wCa = b * 56.08;
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: (wSi / (wSi + wCa)) * 100, CaO: (wCa / (wSi + wCa)) * 100 },
      1600,
    );
    expect(r.thermalState).not.toBe('BELOW_LIQUIDUS');
    // N = b/(2a+b) = 0.25 → αN = 4.00×0.25 = 1.0 → E_V = E/2
    expect(r.alphaWeightedSum).toBeCloseTo(1.0, 5);
    expect(r.E_V_J_mol).toBeCloseTo(NAKAMOTO_2007.E_SiO2_J / 2, 0);
    expect(r.viscosity_Pas).toBeLessThan(
      GlassViscosityNakamoto.calcNakamotoViscosity({ SiO2: 100 }, 1600).viscosity_Pas,
    );
  });

  it('applies α_CaF₂ = 10.8 when CaO ≥ CaF₂ (2009 path)', () => {
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 40, CaO: 40, CaF2: 20 },
      1600,
    );
    expect(r.warnings.some((w) => w.includes('2009'))).toBe(true);
    expect(Number.isFinite(r.viscosity_Pas)).toBe(true);
    expect(r.alphaWeightedSum).toBeGreaterThan(0);
  });

  it('returns undefined viscosity when CaF₂ > CaO', () => {
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 40, CaO: 10, CaF2: 50 },
      1600,
    );
    expect(Number.isNaN(r.viscosity_Pas)).toBe(true);
    expect(r.warnings.some((w) => w.includes('CaO ≥ CaF₂'))).toBe(true);
  });

  it('uses negative α_(K in Al) in K₂O–Al₂O₃ ternaries', () => {
    // Basic-rich: b > c so Al–BO term uses α_K in Al = −0.69
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 50, K2O: 35, Al2O3: 15 },
      1500,
    );
    expect(Number.isFinite(r.viscosity_Pas)).toBe(true);
    // αN can be smaller than oxide-only Na₂O analogue because α_K in Al < 0
    const withNa = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 50, Na2O: 35, Al2O3: 15 },
      1500,
    );
    expect(r.alphaWeightedSum!).toBeLessThan(withNa.alphaWeightedSum!);
  });
});
