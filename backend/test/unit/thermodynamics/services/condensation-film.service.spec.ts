import { BadRequestException } from '@nestjs/common';
import { CondensationFilmService } from '../../../../src/modules/thermodynamics/services/condensation-film.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';
import { WaterEnthalpyVaporization } from '../../../../src/modules/thermodynamics/utils/water-enthalpy-vaporization';

describe('CondensationFilmService', () => {
  let service: CondensationFilmService;

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    service = new CondensationFilmService(new CompoundFluidPropsService(gasProps, transport));
  });

  it('auto-resolves water film props at atmospheric saturation', () => {
    const film = service.resolve({
      geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
      dimensions: { b: 0.5 },
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 373.15,
      T_surface_K: 363.15,
      P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
    });
    expect(film.rho_l).toBeGreaterThan(900);
    expect(film.rho_v).toBeGreaterThan(0.5);
    expect(film.rho_v).toBeLessThan(0.7);
    expect(film.mu_l).toBeGreaterThan(0);
    expect(film.lambda_l).toBeGreaterThan(0.4);
    expect(film.Cp_l).toBeGreaterThan(3000);
    expect(film.h_fg).toBeGreaterThan(2e6);
    expect(film.deltaT_K).toBeCloseTo(10, 8);
  });

  it('prefers explicit overrides over water auto', () => {
    const film = service.resolve({
      geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 373.15,
      T_surface_K: 363.15,
      condensation: { rho_l: 999, h_fg: 2.5e6 },
    });
    expect(film.rho_l).toBe(999);
    expect(film.h_fg).toBe(2.5e6);
    expect(film.mu_l).toBeGreaterThan(0);
  });

  it('throws when non-water film is incomplete', () => {
    expect(() =>
      service.resolve({
        geometry: FlowGeometry.CONDENSATION_HORIZONTAL_TUBE,
        fluid: 'N2',
        T_fluid_K: 350,
        T_surface_K: 340,
        condensation: { rho_l: 800 },
      }),
    ).toThrow(BadRequestException);
  });
});

describe('WaterEnthalpyVaporization', () => {
  it('returns ~2.26 MJ/kg near 100 °C (VDI PPDS-12)', () => {
    const h_fg = WaterEnthalpyVaporization.at(373.15);
    expect(h_fg).toBeGreaterThan(2.2e6);
    expect(h_fg).toBeLessThan(2.4e6);
  });
});
