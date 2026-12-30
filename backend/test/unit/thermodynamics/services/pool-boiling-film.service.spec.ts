import { BadRequestException } from '@nestjs/common';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';
import { PoolBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/pool-boiling-correlations';
import { POOL_BOILING } from '../../../../src/modules/thermodynamics/constants/pool-boiling.constants';

describe('PoolBoilingFilmService', () => {
  let service: PoolBoilingFilmService;

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    service = new PoolBoilingFilmService(new CompoundFluidPropsService(gasProps, transport));
  });

  const waterDto = {
    geometry: FlowGeometry.POOL_BOILING,
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_fluid_K: 373.15,
    T_surface_K: 385,
    P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
  };

  it('auto-resolves water pool-boiling props and forms a positive Rohsenow α', () => {
    const props = service.resolve(waterDto);
    expect(props.rho_l).toBeGreaterThan(900);
    expect(props.rho_v).toBeGreaterThan(0.5);
    expect(props.rho_v).toBeLessThan(0.7);
    expect(props.sigma).toBeGreaterThan(0);
    expect(props.h_fg).toBeGreaterThan(2e6);
    expect(props.T_sat_K).toBeGreaterThan(370);
    expect(props.T_sat_K).toBeLessThan(376);
    expect(props.deltaT_K).toBeCloseTo(385 - props.T_sat_K, 8);
    expect(props.capillaryLength_m).toBeGreaterThan(0);
    const alpha = PoolBoilingCorrelations.rohsenow(props);
    expect(alpha).toBeGreaterThan(0);
    expect(PoolBoilingCorrelations.alpha(CorrelationName.Cooper, props)).toBeGreaterThan(0);
    expect(PoolBoilingCorrelations.alpha(CorrelationName.GorenfloPool, props)).toBeGreaterThan(0);
  });

  it('evaluates Tolubinsky and Stephan from saturation-line water props', () => {
    const props = service.resolve(waterDto);
    const a_l = props.lambda_l / (props.rho_l * props.Cp_l);
    const nu = props.mu_l / props.rho_l;
    const capillaryInv = (props.g_m_s2 * (props.rho_l - props.rho_v)) / props.sigma;
    const c = POOL_BOILING.tolubinskyNuPrefactor * props.lambda_l * Math.sqrt(capillaryInv)
      * ((a_l / nu) ** POOL_BOILING.tolubinskyPrandtlRatioExponent)
      * ((1 / (props.h_fg * props.rho_v * POOL_BOILING.tolubinskyWaterGrowth_m_s))
        ** POOL_BOILING.tolubinskyKExponent);
    expect(c).toBeGreaterThan(3.2);
    expect(c).toBeLessThan(3.7);
    const tolubinsky = PoolBoilingCorrelations.alpha(CorrelationName.TolubinskyKobasko, props);
    const stephan = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, props);
    expect(tolubinsky).toBeGreaterThan(1e4);
    expect(stephan).toBeGreaterThan(5e3);
  });

  it('prefers explicit Rohsenow overrides over water defaults', () => {
    const props = service.resolve({ ...waterDto, poolBoiling: { Csf: 0.006, Rp_um: 2 } });
    expect(props.Csf).toBe(0.006);
    expect(props.Rp_um).toBe(2);
    expect(props.rho_l).toBeGreaterThan(900);
  });

  it('throws when the wall is not above saturation', () => {
    expect(() => service.resolve({ ...waterDto, T_surface_K: 370 })).toThrow(BadRequestException);
  });

  it('uses the pressure boiling point when the bath is subcooled', () => {
    const saturated = service.resolve(waterDto);
    const subcooled = service.resolve({ ...waterDto, T_fluid_K: 293.15, T_surface_K: 454.15 });
    expect(subcooled.T_sat_K).toBeGreaterThan(370);
    expect(subcooled.T_sat_K).toBeLessThan(376);
    expect(subcooled.deltaT_K).toBeCloseTo(454.15 - subcooled.T_sat_K, 8);
    expect(subcooled.rho_v).toBeCloseTo(saturated.rho_v, 8);
    expect(subcooled.lambda_l).toBeCloseTo(saturated.lambda_l, 8);
  });

  it('keeps an explicit T_sat override', () => {
    const props = service.resolve({
      ...waterDto,
      T_fluid_K: 293.15,
      T_surface_K: 400,
      poolBoiling: { T_sat_K: 380 },
    });
    expect(props.T_sat_K).toBe(380);
    expect(props.deltaT_K).toBe(20);
  });

  it('throws when a non-water fluid has incomplete overrides', () => {
    expect(() =>
      service.resolve({
        geometry: FlowGeometry.POOL_BOILING,
        fluid: 'N2',
        T_fluid_K: 350,
        T_surface_K: 360,
        poolBoiling: { rho_l: 800 },
      }),
    ).toThrow(BadRequestException);
  });
});
