import { BadRequestException } from '@nestjs/common';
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
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';

describe('DimensionlessCalculationService tiny packs', () => {
  let service: DimensionlessCalculationService;

  const pipe = {
    geometry: FlowGeometry.PIPE_CIRCULAR,
    dimensions: { a: 0.05 },
    fluid: 'air' as const,
    T_fluid_K: 300,
    w_m_s: 10,
  };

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

  it('nusseltTiny returns only Nu and correlation', () => {
    const tiny = service.nusseltTiny(pipe);
    expect(Object.keys(tiny).sort()).toEqual(['Nu', 'correlation']);
    expect(tiny.Nu).toBeGreaterThan(0);
  });

  it('nusseltTiny with compareAll returns the rich comparison pack', () => {
    const pack = service.nusseltTiny({ ...pipe, compareAll: true });
    expect(pack).toHaveProperty('allCorrelations');
    expect(pack).toHaveProperty('Re');
  });

  it('nusselt keeps the rich pack and fills allCorrelations when asked', () => {
    const rich = service.nusselt(pipe);
    expect(rich.Re).toBeGreaterThan(0);
    expect(rich.h_W_m2K).toBeGreaterThan(0);
    expect(rich.allCorrelations).toBeUndefined();
    const compared = service.nusselt({ ...pipe, compareAll: true });
    expect(Object.keys(compared.allCorrelations ?? {}).length).toBeGreaterThan(1);
  });

  it('htc returns only the convective coefficient', () => {
    const tiny = service.htc(pipe);
    expect(Object.keys(tiny)).toEqual(['h_W_m2K']);
    expect(tiny.h_W_m2K).toBeGreaterThan(0);
    expect(tiny.h_W_m2K).toBeCloseTo(service.nusselt(pipe).h_W_m2K!, 8);
  });

  it('htc throws when the coefficient is not defined', () => {
    jest.spyOn(DimensionlessNumbersService.prototype, 'nusselt').mockReturnValue({
      Nu: 1,
      correlation: CorrelationName.Gnielinski,
      regime: FlowRegime.TURBULENT,
      isNatural: false,
      preferredUsed: false,
      rangeValid: true,
    });
    expect(() => service.htc(pipe)).toThrow(BadRequestException);
  });
});
