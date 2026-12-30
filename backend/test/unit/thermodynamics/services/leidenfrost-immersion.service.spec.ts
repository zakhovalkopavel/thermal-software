import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { LeidenfrostModel } from '../../../../src/modules/thermodynamics/enums/leidenfrost-model.enum';
import { LeidenfrostRequest } from '../../../../src/modules/thermodynamics/types/leidenfrost-request.type';
import { KalininWallSuperheat } from '../../../../src/modules/thermodynamics/utils/kalinin-wall-superheat';
import { leidenfrostGate } from '../leidenfrost-gate.factory';

const WATER_T_SAT_K = 373.15;
const ATMOSPHERE_PA = 101325;

function water(wallCompoundId: string, subcooling_K: number, extra: Partial<LeidenfrostRequest> = {}) {
  return leidenfrostGate().evaluate({
    compoundId: 'water',
    T_fluid_K: WATER_T_SAT_K - subcooling_K,
    T_sat_K: WATER_T_SAT_K,
    P_Pa: ATMOSPHERE_PA,
    wallCompoundId,
    ...extra,
  });
}

describe('Leidenfrost gate for steel in water and for other liquids', () => {
  it('has no jump at saturation for water on copper', () => {
    const saturated = water('copper', 0);
    const colder = water('copper', 0.1);
    expect(saturated.model).toBe(LeidenfrostModel.Carbajo);
    expect(Math.abs(saturated.temperature_K! - colder.temperature_K!)).toBeLessThan(5);
    expect(saturated.temperature_K! - WATER_T_SAT_K).toBeLessThan(100);
  });

  it('puts AISI 304 in 20 °C water above 600 K superheat', () => {
    const result = water('aisi_304', 80);
    expect(result.temperature_K! - WATER_T_SAT_K).toBeGreaterThan(600);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('raises the oxidized stainless value above the clean one', () => {
    const clean = water('aisi_304', 60);
    const oxidized = water('aisi_304', 60, { wallOxidized: true });
    expect(oxidized.temperature_K!).toBeGreaterThan(clean.temperature_K!);
  });

  it('warns near saturation on a vertical cylinder and not at 20 K subcooling', () => {
    const near = water('aisi_304', 0, { geometry: FlowGeometry.VERTICAL_CYLINDER });
    const cold = water('aisi_304', 20, { geometry: FlowGeometry.VERTICAL_CYLINDER });
    expect(near.model).toBe(LeidenfrostModel.PetersonBajorek);
    expect(near.warnings.join(' ')).toMatch(/150 K high/);
    expect(cold.warnings.join(' ')).not.toMatch(/150 K high/);
  });

  it('uses Baumeister–Simon for acetone on copper near the measured 82–84 K', () => {
    const result = leidenfrostGate().evaluate({
      compoundId: 'acetone', T_fluid_K: 329.15, P_Pa: ATMOSPHERE_PA, wallCompoundId: 'copper',
    });
    expect(result.model).toBe(LeidenfrostModel.BaumeisterSimon);
    expect(result.temperature_K! - 329.15).toBeGreaterThan(70);
    expect(result.temperature_K! - 329.15).toBeLessThan(100);
  });

  it('uses the general Carbajo form above a pressure ratio of 0.16', () => {
    const result = leidenfrostGate().evaluate({
      compoundId: 'dichlorodifluoromethane', T_fluid_K: 300, P_Pa: 7e5, wallCompoundId: 'nickel',
    });
    expect(result.model).toBe(LeidenfrostModel.CarbajoGeneral);
  });

  it('needs a contact angle for Kalinin (62) on a liquid other than water', () => {
    const request: LeidenfrostRequest = {
      compoundId: 'acetone', T_fluid_K: 329.15, P_Pa: ATMOSPHERE_PA, wallCompoundId: 'copper',
      method: LeidenfrostModel.KalininWetting,
    };
    expect(leidenfrostGate().evaluate(request).reason).toMatch(/contact angle/);
    expect(leidenfrostGate().evaluate({ ...request, contactAngle_deg: 0 }).temperature_K)
      .toBeGreaterThan(329.15);
  });

  it('evaluates Kalinin (62) and (63) by hand', () => {
    const minimum = KalininWallSuperheat.minimumK({
      criticalTemperature_K: 600, bathTemperature_K: 300, beta: 0.04, contactAngle_deg: 0,
    });
    expect(minimum).toBeCloseTo(300 * (0.16 + 2.5 * 0.2 + 0.0016), 6);
    expect(KalininWallSuperheat.peakK(minimum)).toBeCloseTo(0.6 * minimum, 6);
  });
});
