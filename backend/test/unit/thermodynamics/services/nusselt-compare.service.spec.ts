import { NusseltCompareService } from '../../../../src/modules/thermodynamics/services/nusselt-compare.service';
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
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { CorrelationSelectorHelper } from '../../../../src/modules/thermodynamics/utils/correlation-selector';

describe('NusseltCompareService', () => {
  let compare: NusseltCompareService;
  let numbers: DimensionlessNumbersService;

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
    numbers = new DimensionlessNumbersService();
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
    compare = new NusseltCompareService(
      numbers,
      props,
      fluidResolve,
      new PoolBoilingRangeService(
        new ChfService(new ChfFilmService(compoundFluidProps)),
        new PoolBoilingFilmService(compoundFluidProps),
      ),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fills allCorrelations for the geometry', () => {
    const result = compare.nusseltCompare({ ...pipe, compareAll: true });
    expect(result.Nu).toBeGreaterThan(0);
    expect(result.Re).toBeGreaterThan(0);
    expect(result.allCorrelations).toBeDefined();
    expect(Object.keys(result.allCorrelations!).length).toBeGreaterThan(1);
  });

  it('returns only the selected compareKeys subset', () => {
    const result = compare.nusseltCompare({
      ...pipe,
      compareKeys: ['gnielinski', 'dittus_boelter'] as never,
    });
    expect(Object.keys(result.allCorrelations ?? {}).sort()).toEqual(['dittus_boelter', 'gnielinski']);
  });

  it('evaluates more correlations than the core Nusselt path', () => {
    const run = jest.spyOn(CorrelationSelectorHelper, 'run');
    const resolved = {
      Re: 8000,
      Pr: 0.7,
      Gr: 0,
      Ra: 0,
      lambda: 0.026,
      mu_f: 1.8e-5,
      nu_f: 1.5e-5,
    };
    numbers.nusselt(pipe, resolved);
    const coreCalls = run.mock.calls.length;
    run.mockClear();
    compare.nusseltCompare({ ...pipe, compareAll: true });
    expect(coreCalls).toBe(1);
    expect(run.mock.calls.length).toBeGreaterThan(coreCalls);
  });
});
