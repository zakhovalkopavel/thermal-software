import { GAS_REGISTRY, FLUID_REGISTRY } from '../../../../../src/common/thermal/compound/gas/registry';
import { STANDARD_CONDITIONS } from '../../../../../src/common/thermal/constants/standard-conditions.constants';
import { CompoundLiquidValue } from '../../../../../src/common/thermal/utils/compound-data/compound-liquid-value';
import { DensityModel } from '../../../../../src/modules/thermodynamics/enums/density-model.enum';
import { Species } from '../../../../../src/modules/thermodynamics/enums/species.enum';
import { GasDensitySwitchInput } from '../../../../../src/modules/thermodynamics/types/gas-density-switch-input.type';
import { CoolpropHelmholtzData } from '../../../../../src/modules/thermodynamics/utils/density/coolprop-helmholtz-data';
import { GasDensity } from '../../../../../src/modules/thermodynamics/utils/density/gas-density';
import { GasDensitySwitch } from '../../../../../src/modules/thermodynamics/utils/density/gas-density-switch';
import { HelmholtzDensity } from '../../../../../src/modules/thermodynamics/utils/density/helmholtz-density';
import { PengRobinson } from '../../../../../src/modules/thermodynamics/utils/density/peng-robinson';

describe('GasDensitySwitch', () => {
  beforeEach(() => CoolpropHelmholtzData.resetCache());

  const P_atm = STANDARD_CONDITIONS.PRESSURE_PA;
  const REL_TOL = 0.005;

  const base = (over: Partial<GasDensitySwitchInput> = {}): GasDensitySwitchInput => ({
    Tr: 2,
    Pr: 0.02,
    hasCriticals: true,
    pureWater: false,
    allPengRobinson: true,
    allCoolprop: true,
    requested: DensityModel.Auto,
    T_K: 300,
    P_Pa: P_atm,
    ...over,
  });

  it('uses the confirmed ideal-gas P_r bands', () => {
    expect(GasDensitySwitch.idealMaxPr(1.8)).toBe(0.10);
    expect(GasDensitySwitch.idealMaxPr(1.3)).toBe(0.03);
    expect(GasDensitySwitch.idealMaxPr(1.0)).toBe(0.015);
    expect(GasDensitySwitch.idealMaxPr(0.80)).toBe(0.006);
    expect(GasDensitySwitch.idealMaxPr(0.75)).toBe(0.005);
    expect(GasDensitySwitch.idealMaxPr(0.74)).toBe(0);
  });

  it('uses the confirmed Peng–Robinson P_r bands', () => {
    expect(GasDensitySwitch.pengRobinsonMaxPr(1.3)).toBe(0.15);
    expect(GasDensitySwitch.pengRobinsonMaxPr(1.0)).toBe(0.08);
    expect(GasDensitySwitch.pengRobinsonMaxPr(0.80)).toBe(0.03);
    expect(GasDensitySwitch.pengRobinsonMaxPr(0.70)).toBe(0.01);
    expect(GasDensitySwitch.pengRobinsonMaxPr(0.69)).toBe(0);
  });

  it('selects ideal, then Peng–Robinson, then Helmholtz', () => {
    expect(GasDensitySwitch.select(base())).toBe(DensityModel.Ideal);
    expect(GasDensitySwitch.select(base({ Pr: 0.12 }))).toBe(DensityModel.PengRobinson);
    expect(GasDensitySwitch.select(base({ Pr: 0.20 }))).toBe(DensityModel.Helmholtz);
  });

  it('skips Peng–Robinson for pure water', () => {
    expect(GasDensitySwitch.select(base({
      Tr: 0.77,
      Pr: 0.008,
      pureWater: true,
    }))).toBe(DensityModel.Helmholtz);
    expect(() => GasDensitySwitch.select(base({
      pureWater: true,
      requested: DensityModel.PengRobinson,
    }))).toThrow(/pure water/);
  });

  it('refuses forced ideal gas outside the envelope', () => {
    expect(() => GasDensitySwitch.select(base({
      Pr: 0.20,
      requested: DensityModel.Ideal,
    }))).toThrow(/Ideal-gas density refused/);
  });

  it('allows fallback ideal gas only at low P and T ≥ 400 K', () => {
    expect(GasDensitySwitch.select(base({
      hasCriticals: false,
      T_K: 450,
      P_Pa: 1e5,
    }))).toBe(DensityModel.Ideal);
    expect(GasDensitySwitch.select(base({
      hasCriticals: false,
      allCoolprop: false,
      T_K: 350,
      P_Pa: 1e5,
    }))).toBe(DensityModel.PengRobinson);
  });

  it('honours forced ideal, Peng–Robinson, and Helmholtz requests', () => {
    expect(GasDensitySwitch.select(base({ requested: DensityModel.Ideal }))).toBe(DensityModel.Ideal);
    expect(GasDensitySwitch.select(base({
      requested: DensityModel.PengRobinson,
    }))).toBe(DensityModel.PengRobinson);
    expect(GasDensitySwitch.select(base({
      requested: DensityModel.Helmholtz,
    }))).toBe(DensityModel.Helmholtz);
  });

  it('refuses forced Peng–Robinson or Helmholtz when data are missing', () => {
    expect(() => GasDensitySwitch.select(base({
      requested: DensityModel.PengRobinson,
      allPengRobinson: false,
    }))).toThrow(/T_c, P_c and ω/);
    expect(() => GasDensitySwitch.select(base({
      requested: DensityModel.Helmholtz,
      allCoolprop: false,
    }))).toThrow(/CoolProp key/);
  });

  it('keeps Peng–Robinson outside its envelope when Helmholtz is unavailable', () => {
    expect(GasDensitySwitch.select(base({
      Tr: 0.82,
      Pr: 0.20,
      allCoolprop: false,
    }))).toBe(DensityModel.PengRobinson);
  });

  it('throws when neither Peng–Robinson nor Helmholtz data exist', () => {
    expect(() => GasDensitySwitch.select(base({
      Tr: 0.60,
      Pr: 0.20,
      allCoolprop: false,
      allPengRobinson: false,
    }))).toThrow(/Gas density refused/);
  });
});

describe('GasDensity auto switch', () => {
  beforeEach(() => CoolpropHelmholtzData.resetCache());

  const P_atm = STANDARD_CONDITIONS.PRESSURE_PA;
  const REL_TOL = 0.005;

  it('uses ideal gas for N2 at 300 K, 1 atm', () => {
    const n2 = GAS_REGISTRY.N2;
    const rho = GasDensity.forCompound(n2, 300, P_atm);
    const ideal = GasDensity.ideal(n2.Mr, 300, P_atm);
    expect(rho).toBeCloseTo(ideal, 12);
  });

  it('uses Peng–Robinson for CO2 at 300 K, 1 atm', () => {
    const co2 = GAS_REGISTRY.CO2;
    const rho = GasDensity.forCompound(co2, 300, P_atm);
    const pr = PengRobinson.pureMassDensity(
      {
        Mr: co2.Mr,
        Tc: co2.criticalTemperature!,
        Pc: co2.criticalPressure!,
        omega: co2.acentricFactor!,
      },
      300,
      P_atm,
    );
    expect(rho).toBeCloseTo(pr, 10);
  });

  it('uses Helmholtz for steam at 400 K, 1 atm', () => {
    const steam = GAS_REGISTRY.H2O;
    const rho = GasDensity.forCompound(steam, 400, P_atm);
    const helm = HelmholtzDensity.pureMassDensity('Water', 400, P_atm);
    expect(rho).toBeCloseTo(helm, 10);
  });

  it('uses ideal gas for steam at 500 K, 1 atm and stays within 0.5 % of Helmholtz', () => {
    const steam = GAS_REGISTRY.H2O;
    const rho = GasDensity.forCompound(steam, 500, P_atm);
    const ideal = GasDensity.ideal(steam.Mr, 500, P_atm);
    const helm = HelmholtzDensity.pureMassDensity('Water', 500, P_atm);
    expect(rho).toBeCloseTo(ideal, 12);
    expect(Math.abs(rho / helm - 1)).toBeLessThan(REL_TOL);
  });

  it('uses Helmholtz for N2 at 300 K, 5 MPa', () => {
    const n2 = GAS_REGISTRY.N2;
    const rho = GasDensity.forCompound(n2, 300, 5e6);
    const helm = HelmholtzDensity.pureMassDensity('Nitrogen', 300, 5e6);
    expect(rho).toBeCloseTo(helm, 10);
  });

  it('routes air through the mixture switch at 1 atm', () => {
    const air = FLUID_REGISTRY.air;
    const rho = GasDensity.forCompound(air, 300, P_atm);
    const mix = GasDensity.forMixture(
      air.composition as Partial<Record<Species, number>>,
      300,
      P_atm,
    );
    expect(rho).toBeCloseTo(mix, 12);
    const helm = HelmholtzDensity.pureMassDensity(
      'Air',
      300,
      P_atm,
    );
    expect(Math.abs(rho / helm - 1)).toBeLessThan(REL_TOL);
  });

  it('honours a Helmholtz override on air', () => {
    const air = FLUID_REGISTRY.air;
    const rho = GasDensity.forCompound(air, 300, P_atm, DensityModel.Helmholtz);
    const helm = HelmholtzDensity.pureMassDensity('Air', 300, P_atm);
    expect(rho).toBeCloseTo(helm, 10);
  });

  it('keeps saturation-line water vapour on Helmholtz when Psat is present', () => {
    const liquid = CompoundLiquidValue.forTransport('water');
    const rho = GasDensity.forCompound(
      { ...GAS_REGISTRY.H2O, vaporPressure: liquid.vaporPressure },
      373.15,
      P_atm,
    );
    const helm = HelmholtzDensity.pureMassDensity('Water', 373.15, P_atm);
    expect(rho).toBeCloseTo(helm, 10);
  });

  it('refuses ideal gas near saturation when Psat is present', () => {
    const liquid = CompoundLiquidValue.forTransport('water');
    expect(() => GasDensity.forCompound(
      { ...GAS_REGISTRY.H2O, vaporPressure: liquid.vaporPressure },
      373.15,
      P_atm,
      DensityModel.Ideal,
    )).toThrow(/saturation/);
  });

  it('treats a one-species mixture as the pure fluid', () => {
    const rho = GasDensity.forMixture({ N2: 1 }, 300, P_atm);
    expect(rho).toBeCloseTo(GasDensity.forCompound(GAS_REGISTRY.N2, 300, P_atm), 12);
  });

  it('returns ideal-gas density of an empty mixture as zero', () => {
    expect(GasDensity.forMixture({}, 300, P_atm)).toBe(0);
  });

  it('uses Helmholtz for an N2–O2 mixture at 5 MPa', () => {
    const mix = { N2: 0.79, O2: 0.21 };
    const rho = GasDensity.forMixture(mix, 300, 5e6);
    const helm = HelmholtzDensity.mixtureMassDensity(
      ['Nitrogen', 'Oxygen'],
      [0.79, 0.21],
      300,
      5e6,
    );
    expect(rho).toBeCloseTo(helm, 8);
  });

  it('refuses near-saturation density without a CoolProp key', () => {
    const liquid = CompoundLiquidValue.forTransport('water');
    expect(() => GasDensity.forCompound(
      {
        ...GAS_REGISTRY.H2O,
        coolpropKey: undefined,
        vaporPressure: liquid.vaporPressure,
      },
      373.15,
      P_atm,
    )).toThrow(/CoolProp Helmholtz/);
  });

  it('uses last-resort Peng–Robinson for SO3 outside the PR envelope', () => {
    const so3 = GAS_REGISTRY.SO3;
    const P = 1e6;
    const rho = GasDensity.forCompound(so3, 400, P);
    const pr = PengRobinson.pureMassDensity(
      {
        Mr: so3.Mr,
        Tc: so3.criticalTemperature!,
        Pc: so3.criticalPressure!,
        omega: so3.acentricFactor!,
      },
      400,
      P,
    );
    expect(rho).toBeCloseTo(pr, 10);
  });
});
