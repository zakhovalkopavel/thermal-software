import { DimensionlessCalculationService } from '../../../../src/modules/thermodynamics/services/dimensionless-calculation.service';
import { DimensionlessNumbersService } from '../../../../src/modules/thermodynamics/services/dimensionless-numbers.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { CondensationFilmService } from '../../../../src/modules/thermodynamics/services/condensation-film.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { FilmBoilingFilmService } from '../../../../src/modules/thermodynamics/services/film-boiling-film.service';
import { FlowBoilingFilmService } from '../../../../src/modules/thermodynamics/services/flow-boiling-film.service';
import { FluidizedBedFilmService } from '../../../../src/modules/thermodynamics/services/fluidized-bed-film.service';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';
import { DimensionlessPropsService } from '../../../../src/modules/thermodynamics/services/dimensionless-props.service';
import { FluidResolveService } from '../../../../src/modules/thermodynamics/services/fluid-resolve.service';
import { NusseltCompareService } from '../../../../src/modules/thermodynamics/services/nusselt-compare.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';

describe('DimensionlessCalculationService boiling HTC', () => {
  let service: DimensionlessCalculationService;

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    const numbers = new DimensionlessNumbersService();
    const compoundFluidProps = new CompoundFluidPropsService(gasProps, transport);
    const props = new DimensionlessPropsService(
      numbers,
      new CondensationFilmService(compoundFluidProps),
      new PoolBoilingFilmService(compoundFluidProps),
      new FilmBoilingFilmService(compoundFluidProps),
      new FlowBoilingFilmService(compoundFluidProps),
      new FluidizedBedFilmService(compoundFluidProps, new SolidPropertyService()),
    );
    const fluidResolve = new FluidResolveService(gasProps, transport, compoundFluidProps);
    const poolRange = new PoolBoilingRangeService(
      new ChfService(new ChfFilmService(compoundFluidProps)),
      new PoolBoilingFilmService(compoundFluidProps),
    );
    service = new DimensionlessCalculationService(
      numbers,
      props,
      fluidResolve,
      new NusseltCompareService(numbers, props, fluidResolve, poolRange),
      poolRange,
    );
  });

  const water = {
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_fluid_K: 373.15,
    P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
    w_m_s: 0,
  };

  it('auto-selects Rohsenow for water pool boiling and returns h', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.POOL_BOILING,
      T_surface_K: 385,
    });
    expect(res.correlation).toBe(CorrelationName.Rohsenow);
    expect(res.h_W_m2K).toBeGreaterThan(0);
    expect(res.Nu).toBeGreaterThan(0);
  });

  it('evaluates subcooled-bath pool boiling on the pressure saturation line', () => {
    const saturated = service.nusselt({
      ...water,
      geometry: FlowGeometry.POOL_BOILING,
      T_surface_K: 454.15,
      compareAll: true,
    });
    const subcooled = service.nusselt({
      ...water,
      geometry: FlowGeometry.POOL_BOILING,
      T_fluid_K: 293.15,
      T_surface_K: 454.15,
      compareAll: true,
    });
    expect(subcooled.Pr).toBeCloseTo(saturated.Pr, 8);
    expect(subcooled.h_W_m2K).toBeCloseTo(saturated.h_W_m2K!, 6);
    expect(subcooled.regime).toBe('nucleate');
    expect(subcooled.isNatural).toBe(false);
    expect(subcooled.rangeValid).toBe(false);
    expect(subcooled.warning).toMatch(/critical heat flux/i);
    expect(subcooled.allCorrelations?.tolubinsky_kobasko.Nu).toBeGreaterThan(1);
    expect(subcooled.allCorrelations?.stephan_abdelsalam.Nu).toBeGreaterThan(1);
    expect(subcooled.allCorrelations?.rohsenow.rangeValid).toBe(false);
  });

  it('keeps a modest water superheat inside the nucleate CHF window', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.POOL_BOILING,
      T_surface_K: 385,
    });
    expect(res.regime).toBe('nucleate');
    expect(res.isNatural).toBe(false);
    expect(res.rangeValid).toBe(true);
    expect(res.h_W_m2K).toBeGreaterThan(0);
    expect(res.h_W_m2K).toBeLessThan(1e5);
  });

  it('uses the preferred pool-boiling correlation when it is valid', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.POOL_BOILING,
      T_surface_K: 385,
      preferredCorrelation: CorrelationName.Cooper,
    });
    expect(res.correlation).toBe(CorrelationName.Cooper);
    expect(res.preferredUsed).toBe(true);
    expect(res.h_W_m2K).toBeGreaterThan(0);
  });

  it('auto-selects Bromley on a film-boiling horizontal cylinder', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER,
      dimensions: { a: 0.01 },
      T_surface_K: 500,
    });
    expect(res.correlation).toBe(CorrelationName.BromleyFilmCylinder);
    expect(res.h_W_m2K).toBeGreaterThan(0);
  });

  it('auto-selects Isachenko on a film-boiling vertical plate', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.FILM_BOILING_VERTICAL_PLATE,
      dimensions: { b: 0.1 },
      T_surface_K: 500,
    });
    expect(res.correlation).toBe(CorrelationName.IsachenkoFilmVertical);
    expect(res.h_W_m2K).toBeGreaterThan(0);
  });
});
