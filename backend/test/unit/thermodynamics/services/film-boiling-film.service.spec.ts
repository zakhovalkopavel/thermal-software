import { BadRequestException } from '@nestjs/common';
import { FilmBoilingFilmService } from '../../../../src/modules/thermodynamics/services/film-boiling-film.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';
import { FilmBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/film-boiling-correlations';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';

describe('FilmBoilingFilmService', () => {
  let service: FilmBoilingFilmService;

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    service = new FilmBoilingFilmService(new CompoundFluidPropsService(gasProps, transport));
  });

  const waterDto = {
    geometry: FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER,
    dimensions: { a: 0.01 },
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_fluid_K: 373.15,
    T_surface_K: 500,
    P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
  };

  it('auto-resolves water film-boiling props and forms a positive Bromley α', () => {
    const props = service.resolve(waterDto);
    expect(props.rho_l).toBeGreaterThan(900);
    expect(props.rho_v).toBeGreaterThan(0);
    expect(props.mu_v).toBeGreaterThan(0);
    expect(props.lambda_v).toBeGreaterThan(0);
    expect(props.T_sat_K).toBeGreaterThan(370);
    expect(props.T_sat_K).toBeLessThan(376);
    expect(props.deltaT_K).toBeCloseTo(500 - props.T_sat_K, 8);
    expect(props.T_film_K).toBeCloseTo(0.5 * (500 + props.T_sat_K), 8);
    const alpha = FilmBoilingCorrelations.alpha(CorrelationName.BromleyFilmCylinder, props, 0.02);
    expect(alpha).toBeGreaterThan(0);
  });

  it('uses the pressure boiling point when the bath is subcooled', () => {
    const props = service.resolve({ ...waterDto, T_fluid_K: 293.15, T_surface_K: 500 });
    expect(props.T_sat_K).toBeGreaterThan(370);
    expect(props.T_sat_K).toBeLessThan(376);
    expect(props.deltaT_K).toBeCloseTo(500 - props.T_sat_K, 8);
  });

  it('prefers explicit vapour overrides over water auto', () => {
    const props = service.resolve({ ...waterDto, filmBoiling: { lambda_v: 0.04, h_fg: 2.4e6 } });
    expect(props.lambda_v).toBe(0.04);
    expect(props.h_fg).toBe(2.4e6);
    expect(props.mu_v).toBeGreaterThan(0);
  });

  it('throws when non-water film boiling is incomplete', () => {
    expect(() =>
      service.resolve({
        geometry: FlowGeometry.FILM_BOILING_SPHERE,
        fluid: 'N2',
        T_fluid_K: 350,
        T_surface_K: 500,
        filmBoiling: { rho_l: 800 },
      }),
    ).toThrow(BadRequestException);
  });
});
