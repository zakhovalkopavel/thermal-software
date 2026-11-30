import { PHYSICAL_CONSTANTS } from '../../../../../src/common/thermal/constants/physical.constants';
import { GAS_REGISTRY } from '../../../../../src/common/thermal/compound/gas/registry';
import { STANDARD_CONDITIONS } from '../../../../../src/common/thermal/constants/standard-conditions.constants';
import { CompoundValueBuilder } from '../../../../../src/common/thermal/utils/compound-data/compound-value-builder';
import { IDEAL_GAS_DENSITY_LIMITS } from '../../../../../src/modules/thermodynamics/constants/ideal-gas-density-limits.constants';
import { GasDensity } from '../../../../../src/modules/thermodynamics/utils/density/gas-density';
import { PengRobinson } from '../../../../../src/modules/thermodynamics/utils/density/peng-robinson';

describe('PengRobinson / ideal-gas limits', () => {
  const no = GAS_REGISTRY.NO;
  const so3 = GAS_REGISTRY.SO3;

  it('exposes T_c, P_c, ω on gases without CoolProp (NO, SO3, C2H2)', () => {
    for (const c of [no, so3, GAS_REGISTRY.C2H2]) {
      expect(c.coolpropKey).toBeUndefined();
      expect(PengRobinson.hasParams(c)).toBe(true);
    }
  });

  it('NO at 300 K, 0.1 MPa is within ~2 % of ideal gas', () => {
    const T = 300;
    const P = 1e5;
    const rho = PengRobinson.pureMassDensity(
      { Mr: no.Mr, Tc: no.criticalTemperature!, Pc: no.criticalPressure!, omega: no.acentricFactor! },
      T,
      P,
    );
    const ideal = (P * no.Mr) / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T);
    expect(Math.abs(rho / ideal - 1)).toBeLessThan(0.02);
  });

  it('GasDensity.forCompound(SO3) uses Peng–Robinson, not unrestricted ideal', () => {
    const T = 400;
    const P = 1e5;
    const rho = GasDensity.forCompound(so3, T, P);
    const pr = PengRobinson.pureMassDensity(
      {
        Mr: so3.Mr,
        Tc: so3.criticalTemperature!,
        Pc: so3.criticalPressure!,
        omega: so3.acentricFactor!,
      },
      T,
      P,
    );
    expect(rho).toBeCloseTo(pr, 10);
  });

  it('assertIdealGasAllowed throws when P/P_c is too high', () => {
    const Pc = 5e6;
    const P = IDEAL_GAS_DENSITY_LIMITS.MAX_REDUCED_PRESSURE * Pc * 1.5;
    expect(() => PengRobinson.assertIdealGasAllowed(P, Pc)).toThrow(/Ideal-gas density refused/);
  });

  it('assertIdealGasAllowed throws when P is high and P_c is unknown', () => {
    const P = IDEAL_GAS_DENSITY_LIMITS.MAX_P_PA_WITHOUT_PC * 2;
    expect(() => PengRobinson.assertIdealGasAllowed(P)).toThrow(/Ideal-gas density refused/);
  });

  it('assertIdealGasAllowed allows low P/P_c', () => {
    expect(() => PengRobinson.assertIdealGasAllowed(1e5, 5e6)).not.toThrow();
  });

  it('KCl gas density stays on the vapor root across the old liquid-root cliff', () => {
    const kcl = CompoundValueBuilder.fromId('potassium_chloride');
    const P = STANDARD_CONDITIONS.PRESSURE_PA;
    const TBelow_K = 2093.15; // ~1820 °C — previously liquid-like Z
    const TAbove_K = 2113.15; // ~1840 °C — previously vapor Z
    const rhoBelow = GasDensity.forCompound(kcl, TBelow_K, P);
    const rhoAbove = GasDensity.forCompound(kcl, TAbove_K, P);
    const ideal = (T: number) => (P * kcl.Mr) / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T);

    expect(rhoBelow).toBeLessThan(1);
    expect(rhoAbove).toBeLessThan(1);
    expect(Math.abs(rhoBelow / ideal(TBelow_K) - 1)).toBeLessThan(0.02);
    expect(Math.abs(rhoAbove / ideal(TAbove_K) - 1)).toBeLessThan(0.02);
    expect(Math.abs(rhoBelow / rhoAbove - 1)).toBeLessThan(0.05);
  });
});
