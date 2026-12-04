import { GlassViscosityNakamoto } from '../../../../src/modules/refractory/utils/glass-viscosity-nakamoto';
import { NAKAMOTO_2007 } from '../../../../src/modules/refractory/data/viscosity-parameters.data';
import { PHYSICAL_CONSTANTS } from '../../../../src/common/thermal/constants/physical.constants';
import { molarMassGramsPerMol } from '../../../../src/common/chemistry';

/** Build wt% from mole amounts (keys → moles). */
function wtFromMoles(moles: Record<string, number>): Record<string, number> {
  const masses: Record<string, number> = {};
  let sum = 0;
  for (const [k, n] of Object.entries(moles)) {
    const m = n * molarMassGramsPerMol(k);
    masses[k] = m;
    sum += m;
  }
  const out: Record<string, number> = {};
  for (const [k, m] of Object.entries(masses)) out[k] = (m / sum) * 100;
  return out;
}

describe('GlassViscosityNakamoto', () => {
  /** Pure SiO₂ → E_V = E, η = A exp(E/RT) — 2007/2009 Arrhenius limit */
  it('matches pure-SiO₂ Arrhenius limit (paper A, E)', () => {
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

  /** 2007 binary SiO₂–CaO: N = b/(2a+b); α_CaO = 4.00 (Table 2) */
  it('2007 control: binary SiO₂–CaO α_CaO · N_NBO', () => {
    const a = 0.6;
    const b = 0.4;
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: a, CaO: b }),
      1600,
    );
    expect(r.thermalState).not.toBe('BELOW_LIQUIDUS');
    expect(r.alphaWeightedSum).toBeCloseTo(1.0, 5);
    expect(r.E_V_J_mol).toBeCloseTo(NAKAMOTO_2007.E_SiO2_J / 2, 0);
  });

  /**
   * 2009 Eqs. (3)+(7), no Al, a+d+e=1, d≥e — hand evaluation of paper formulae
   * at 1873 K (temperature used for SiO₂–CaO–CaF₂ iso-viscosity in Fig. 3).
   */
  it('2009 control: SiO₂–CaO–CaF₂ at 1873 K matches hand α sum', () => {
    const a = 0.5;
    const d = 0.35;
    const e = 0.15;
    const denomOx = 2 * a + d; // c = 0, Σbᵢ = 0
    const alphaSum =
      NAKAMOTO_2007.alpha['CaF2'] * (e / denomOx) +
      NAKAMOTO_2007.alpha['CaO'] * ((d - e) / denomOx);
    const E_V = NAKAMOTO_2007.E_SiO2_J / (1 + alphaSum);
    const T_K = 1873;
    const etaExpected =
      NAKAMOTO_2007.A *
      Math.exp(E_V / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T_K));

    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: a, CaO: d, CaF2: e }),
      T_K - 273.15,
    );
    expect(r.warnings.some((w) => w.includes('2009'))).toBe(true);
    expect(r.alphaWeightedSum).toBeCloseTo(alphaSum, 5);
    expect(r.viscosity_Pas).toBeCloseTo(etaExpected, 5);
  });

  /** Paper: α_CaF₂ / α_CaO = 2.7 (2009 text / Table 1) */
  it('2009 parameter control: α_CaF₂ / α_CaO = 2.7', () => {
    expect(
      NAKAMOTO_2007.alpha['CaF2'] / NAKAMOTO_2007.alpha['CaO'],
    ).toBeCloseTo(2.7, 5);
  });

  /**
   * Paper qualitative claim: CaF₂ lowers viscosity more than the same moles of CaO
   * (Shiraishi / 2009 discussion of α_CaF₂/α_CaO).
   */
  it('2009 control: replacing CaO with CaF₂ lowers η at fixed SiO₂', () => {
    const withCaO = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: 0.55, CaO: 0.45 }),
      1600,
    );
    const withCaF2 = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: 0.55, CaO: 0.30, CaF2: 0.15 }),
      1600,
    );
    expect(withCaF2.viscosity_Pas).toBeLessThan(withCaO.viscosity_Pas);
  });

  it('returns undefined viscosity when CaF₂ > CaO after remap', () => {
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 40, CaO: 10, CaF2: 50 },
      1600,
    );
    expect(Number.isNaN(r.viscosity_Pas)).toBe(true);
    expect(r.warnings.some((w) => w.includes('CaO ≥ CaF₂'))).toBe(true);
  });

  it('remaps NaF → CaF₂ + Na₂O then uses 2009 path', () => {
    // 2 NaF + 2.5 CaO → Na2O + CaF2 + 1.5 CaO left (CaO ≥ CaF₂ after remap)
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: 1, CaO: 2.5, NaF: 2 }),
      1500,
    );
    expect(r.warnings.some((w) => w.includes('Remapped NaF'))).toBe(true);
    expect(r.warnings.some((w) => w.includes('2009'))).toBe(true);
    expect(Number.isFinite(r.viscosity_Pas)).toBe(true);
  });

  it('uses negative α_(K in Al) in K₂O–Al₂O₃ ternaries (2007 Table 2)', () => {
    const r = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 50, K2O: 35, Al2O3: 15 },
      1500,
    );
    const withNa = GlassViscosityNakamoto.calcNakamotoViscosity(
      { SiO2: 50, Na2O: 35, Al2O3: 15 },
      1500,
    );
    expect(r.alphaWeightedSum!).toBeLessThan(withNa.alphaWeightedSum!);
  });

  it('warns outside 1100–2100 °C Table 1 envelope', () => {
    const low = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: 0.6, CaO: 0.4 }),
      1000,
    );
    const high = GlassViscosityNakamoto.calcNakamotoViscosity(
      wtFromMoles({ SiO2: 0.6, CaO: 0.4 }),
      2200,
    );
    expect(low.warnings.some((w) => w.includes('below Nakamoto valid range'))).toBe(true);
    expect(high.warnings.some((w) => w.includes('above Nakamoto valid range'))).toBe(true);
  });
});
