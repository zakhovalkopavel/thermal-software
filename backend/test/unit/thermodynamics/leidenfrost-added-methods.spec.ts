import { AhmadMinimumFilm } from '../../../src/modules/thermodynamics/utils/ahmad-minimum-film';
import { LienhardSuperheat } from '../../../src/modules/thermodynamics/utils/lienhard-superheat';
import { SpieglerSuperheat } from '../../../src/modules/thermodynamics/utils/spiegler-superheat';
import { LeidenfrostService } from '../../../src/modules/thermodynamics/services/leidenfrost.service';
import { LeidenfrostModel } from '../../../src/modules/thermodynamics/enums/leidenfrost-model.enum';
import { leidenfrostGate } from './leidenfrost-gate.factory';
import { LEIDENFROST } from '../../../src/modules/thermodynamics/constants/leidenfrost.constants';

describe('added Leidenfrost methods', () => {
  it('reproduces the Spiegler and Lienhard water temperatures', () => {
    expect(SpieglerSuperheat.temperatureK(647.1)).toBeCloseTo((27 / 32) * 647.1, 6);
    const lienhard = LienhardSuperheat.temperatureK(373.15, 647.1)!;
    expect(lienhard).toBeGreaterThan(373.15);
    expect(lienhard).toBeCloseTo(647.1 * (0.905 + 0.095 * (373.15 / 647.1) ** 8), 6);
  });

  it('raises Ahmad T_min on an oxidized surface', () => {
    const clean = AhmadMinimumFilm.temperatureK({
      T_sat_K: 77.3,
      criticalTemperature_K: 126.2,
      liquidInertia: 1000,
      wallInertia: 1e6,
      surfaceFactor: 1,
    })!;
    const oxidized = AhmadMinimumFilm.temperatureK({
      T_sat_K: 77.3,
      criticalTemperature_K: 126.2,
      liquidInertia: 1000,
      wallInertia: 1e6,
      surfaceFactor: 2.3,
    })!;
    expect(oxidized).toBeGreaterThan(clean);
  });

  it('returns a forced Ahmad temperature for nitrogen and refuses water', () => {
    const service = new LeidenfrostService(leidenfrostGate());
    const nitrogen = service.evaluate({
      compoundId: 'nitrogen',
      T_fluid_K: 77.3,
      P_Pa: 101325,
      wallCompoundId: 'copper',
      method: LeidenfrostModel.Ahmad,
    });
    expect(nitrogen.model).toBe(LeidenfrostModel.Ahmad);
    expect(nitrogen.temperature_K).toBeGreaterThan(77.3);
    const water = service.evaluate({
      compoundId: 'water',
      T_fluid_K: 373.15,
      P_Pa: 101325,
      wallCompoundId: 'copper',
      method: LeidenfrostModel.Ahmad,
    });
    expect(water.temperature_K).toBeUndefined();
    expect(water.reason).toBe(LEIDENFROST.ahmadFluidOnly);
  });

  it('uses the gate when the Leidenfrost endpoint omits method', () => {
    const service = new LeidenfrostService(leidenfrostGate());
    const result = service.evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(result.model).toBe(LeidenfrostModel.Carbajo);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });
});
