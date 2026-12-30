import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { CondensationFilmService } from '../../../../src/modules/thermodynamics/services/condensation-film.service';
import { DimensionlessCalculationService } from '../../../../src/modules/thermodynamics/services/dimensionless-calculation.service';
import { DimensionlessNumbersService } from '../../../../src/modules/thermodynamics/services/dimensionless-numbers.service';
import { DimensionlessPropsService } from '../../../../src/modules/thermodynamics/services/dimensionless-props.service';
import { FilmBoilingFilmService } from '../../../../src/modules/thermodynamics/services/film-boiling-film.service';
import { FlowBoilingFilmService } from '../../../../src/modules/thermodynamics/services/flow-boiling-film.service';
import { FluidizedBedFilmService } from '../../../../src/modules/thermodynamics/services/fluidized-bed-film.service';
import { FluidResolveService } from '../../../../src/modules/thermodynamics/services/fluid-resolve.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { KobaskoNucleateWindowService } from '../../../../src/modules/thermodynamics/services/kobasko-nucleate-window.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { NusseltCompareService } from '../../../../src/modules/thermodynamics/services/nusselt-compare.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { SurfaceMaterialKind } from '../../../../src/modules/thermodynamics/enums/surface-material-kind.enum';

function windowService(): KobaskoNucleateWindowService {
  const gas = new GasPropertiesService();
  const transport = new TransportService();
  const compound = new CompoundFluidPropsService(gas, transport);
  const numbers = new DimensionlessNumbersService();
  const poolFilm = new PoolBoilingFilmService(compound);
  const props = new DimensionlessPropsService(
    numbers,
    new CondensationFilmService(compound),
    poolFilm,
    new FilmBoilingFilmService(compound),
    new FlowBoilingFilmService(compound),
    new FluidizedBedFilmService(compound, new SolidPropertyService()),
  );
  const fluidResolve = new FluidResolveService(gas, transport, compound);
  const poolRange = new PoolBoilingRangeService(new ChfService(new ChfFilmService(compound)), poolFilm);
  const compare = new NusseltCompareService(numbers, props, fluidResolve, poolRange);
  const calc = new DimensionlessCalculationService(numbers, props, fluidResolve, compare, poolRange);
  return new KobaskoNucleateWindowService(
    calc,
    poolFilm,
    new LeidenfrostPropsService(compound, new MetalThermalService()),
  );
}

const plate = {
  geometry: FlowGeometry.VERTICAL_PLATE,
  dimensions: { b: 0.4 },
  compoundId: 'water',
  phase: FluidPhase.Liquid,
  T_fluid_K: 353.15,
  T_surface_K: 385,
  P_Pa: 101325,
  w_m_s: 0,
  surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: SurfaceMaterialKind.Metal },
};

describe('KobaskoNucleateWindowService', () => {
  it('places water T_II above saturation for a subcooled plate', () => {
    const window = windowService().forFluid(plate, 373.15);
    expect(window.minimumTemperature_K).toBeGreaterThan(373.15);
    expect(window.minimumTemperature_K).toBeLessThan(385);
  });

  it('computes T_I when initial temperature, conductivity and radius are present', () => {
    const window = windowService().forFluid({
      ...plate,
      kobasko: { T_initial_K: 1073.15, partRadius_m: 0.009 },
    }, 373.15);
    expect(window.maximumTemperature_K).toBeGreaterThan(window.minimumTemperature_K!);
    expect(window.maximumTemperature_K).toBeLessThan(1073.15);
  });

  it('uses the default specimen radius when a plate omits R', () => {
    const window = windowService().forFluid({
      ...plate,
      kobasko: { T_initial_K: 1073.15 },
    }, 373.15);
    expect(window.maximumTemperature_K).toBeGreaterThan(373.15);
    expect(window.maximumTemperature_K).toBeLessThan(1073.15);
  });

  it('uses the default initial temperature when T_o is absent', () => {
    const window = windowService().forFluid(plate, 373.15);
    expect(window.maximumTemperature_K).toBeGreaterThan(373.15);
    expect(window.missing.join(' ')).not.toMatch(/nucleate-start/i);
  });

  it('uses object geometry when the calculation geometry is pool boiling', () => {
    const window = windowService().forFluid({
      ...plate,
      geometry: FlowGeometry.POOL_BOILING,
      dimensions: undefined,
      kobasko: {
        objectGeometry: FlowGeometry.VERTICAL_PLATE,
        objectDimensions: { b: 0.4 },
      },
    }, 373.15);
    expect(window.minimumTemperature_K).toBeGreaterThan(373.15);
  });
});
