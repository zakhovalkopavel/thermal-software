import { GlassViscosityIida } from '../../../../src/modules/refractory/utils/glass-viscosity-iida';
import { IIDA_MODEL } from '../../../../src/modules/refractory/data/viscosity-parameters.data';

describe('GlassViscosityIida (literature A(T)/E(T)+Bi*)', () => {
  const cmas: Record<string, number> = {
    CaO: 40,
    SiO2: 40,
    Al2O3: 10,
    MgO: 10,
  };

  it('returns finite η above liquidus for a CMAS slag', () => {
    const r = GlassViscosityIida.calcIidaViscosity(cmas, 1600);
    expect(r.model).toBe('IIDA');
    expect(r.thermalState).not.toBe('BELOW_LIQUIDUS');
    expect(Number.isFinite(r.viscosity_Pas)).toBe(true);
    expect(r.viscosity_Pas).toBeGreaterThan(1e-4);
    expect(r.B_i_star).toBeDefined();
    expect(r.A).toBeDefined();
    expect(r.E_activation).toBeDefined();
    expect(r.E_activation!).toBeGreaterThan(0);
  });

  it('includes Cr2O3 in the component pack and basicity', () => {
    const withCr = { ...cmas, Cr2O3: 5, SiO2: 35 };
    const r = GlassViscosityIida.calcIidaViscosity(withCr, 1600);
    expect(Number.isFinite(r.viscosity_Pas)).toBe(true);
    expect(r.viscosity_Pas).toBeGreaterThan(1e-4);
  });

  it('A(T) and E(T) match polynomials at 1600 °C', () => {
    const T = 1600 + 273.15;
    const A =
      IIDA_MODEL.A_poly.c0 + IIDA_MODEL.A_poly.c1 * T + IIDA_MODEL.A_poly.c2 * T * T;
    const E =
      IIDA_MODEL.E_poly.c0 + IIDA_MODEL.E_poly.c1 * T + IIDA_MODEL.E_poly.c2 * T * T;
    const r = GlassViscosityIida.calcIidaViscosity(cmas, 1600);
    expect(r.A).toBeCloseTo(A, 5);
    expect(r.E_activation).toBeCloseTo(E, 4);
  });

  it('Liu slag-1 order of magnitude at 1600 °C (~0.08 Pa·s)', () => {
    const slag1 = {
      CaO: 39.4, SiO2: 32.8, MgO: 15.1, Al2O3: 6.3, Cr2O3: 4.4, MnO: 1.7, FeO: 0.4,
    };
    const r = GlassViscosityIida.calcIidaViscosity(slag1, 1600);
    // Liu Table 6 μc ≈ 78 mPa·s with Forsbacka discrete α*; continuous α* differs but same order
    expect(r.viscosity_Pas).toBeGreaterThan(0.01);
    expect(r.viscosity_Pas).toBeLessThan(1.0);
  });

  it('returns BELOW_LIQUIDUS / NaN when T is too low', () => {
    const r = GlassViscosityIida.calcIidaViscosity(cmas, 900);
    expect(r.thermalState).toBe('BELOW_LIQUIDUS');
    expect(Number.isNaN(r.viscosity_Pas)).toBe(true);
  });

  it('warns when CaF2 exceeds 8 mol%', () => {
    const flux = { CaO: 35, SiO2: 35, Al2O3: 10, CaF2: 20 };
    const r = GlassViscosityIida.calcIidaViscosity(flux, 1500);
    expect(r.warnings.some((w) => w.includes('CaF₂') && w.includes('Nakamoto'))).toBe(true);
  });

  it('rejects empty recognisable composition', () => {
    expect(() => GlassViscosityIida.calcIidaViscosity({ UnknownOx: 100 }, 1600)).toThrow(
      /no recognisable/,
    );
  });
});
