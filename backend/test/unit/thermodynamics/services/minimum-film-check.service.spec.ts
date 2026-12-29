import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { MinimumFilmCheckService } from '../../../../src/modules/thermodynamics/services/minimum-film-check.service';
import { MINIMUM_FILM } from '../../../../src/modules/thermodynamics/constants/minimum-film.constants';

function checks(): MinimumFilmCheckService {
  const fluid = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());
  return new MinimumFilmCheckService(
    new LeidenfrostPropsService(fluid, new MetalThermalService()),
    fluid,
  );
}

const water = {
  compoundId: 'water',
  T_fluid_K: 373.15,
  P_Pa: 101325,
  wallCompoundId: 'aluminum',
};

describe('MinimumFilmCheckService', () => {
  it('returns Berenson and Henry temperatures above saturation for water', () => {
    const result = checks().evaluate(water);
    expect(result.berenson.temperature_K).toBeGreaterThan(373.15);
    expect(result.henry.temperature_K).toBeGreaterThan(result.berenson.temperature_K!);
  });

  it('refuses water-only models for ethanol and holds Iloeje flux at rest', () => {
    const ethanol = checks().evaluate({
      ...water,
      compoundId: 'ethanol',
      T_fluid_K: 351.5,
    });
    expect(ethanol.iloeje.reason).toBe(MINIMUM_FILM.waterOnly);
    expect(ethanol.groeneveldStewart.reason).toBe(MINIMUM_FILM.waterOnly);
    expect(ethanol.petersonBajorek.reason).toBe(MINIMUM_FILM.waterOnly);
    expect(ethanol.berenson.temperature_K).toBeGreaterThan(300);

    const rest = checks().evaluate(water);
    expect(rest.iloeje.temperature_K).toBeGreaterThan(373.15);
    expect(rest.iloeje.warnings).toContain(MINIMUM_FILM.iloejeFluxRange);
    expect(rest.groeneveldStewart.temperature_K! - 273.15).toBeCloseTo(289, 0);
    expect(rest.petersonBajorek.temperature_K).toBeGreaterThan(373.15);
  });

  it('refuses Iloeje for negative quality and maps Groeneveld subcooling', () => {
    const negative = checks().evaluate({ ...water, quality: -0.05, massFlux_kg_m2s: 100 });
    expect(negative.iloeje.reason).toBe(MINIMUM_FILM.negativeQuality);

    const cold = checks().evaluate({ ...water, T_fluid_K: 353.15 });
    expect(cold.groeneveldStewart.warnings).toContain(MINIMUM_FILM.groeneveldQualityMap);
    expect(cold.groeneveldStewart.temperature_K).toBeGreaterThan(
      checks().evaluate(water).groeneveldStewart.temperature_K!,
    );
  });
});
