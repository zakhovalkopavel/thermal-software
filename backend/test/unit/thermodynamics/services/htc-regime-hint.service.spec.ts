import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { HtcHintRegime } from '../../../../src/modules/thermodynamics/enums/htc-hint-regime.enum';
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
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { HtcRegimeHintService } from '../../../../src/modules/thermodynamics/services/htc-regime-hint.service';
import { KobaskoNucleateWindowService } from '../../../../src/modules/thermodynamics/services/kobasko-nucleate-window.service';
import { NusseltCompareService } from '../../../../src/modules/thermodynamics/services/nusselt-compare.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { boilingCurve } from '../boiling-curve.factory';
import { leidenfrostGate } from '../leidenfrost-gate.factory';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { LeidenfrostLiquidKind } from '../../../../src/modules/thermodynamics/enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostWallClass } from '../../../../src/modules/thermodynamics/enums/leidenfrost-wall-class.enum';
import { SurfaceMaterialKind } from '../../../../src/modules/thermodynamics/enums/surface-material-kind.enum';

function hintService(): HtcRegimeHintService {
  const gas = new GasPropertiesService();
  const transport = new TransportService();
  const props = new CompoundFluidPropsService(gas, transport);
  const chf = new ChfService(new ChfFilmService(props));
  const poolFilm = new PoolBoilingFilmService(props);
  const poolRange = new PoolBoilingRangeService(chf, poolFilm);
  const numbers = new DimensionlessNumbersService();
  const dimProps = new DimensionlessPropsService(
    numbers,
    new CondensationFilmService(props),
    poolFilm,
    new FilmBoilingFilmService(props),
    new FlowBoilingFilmService(props),
    new FluidizedBedFilmService(props, new SolidPropertyService()),
  );
  const fluidResolve = new FluidResolveService(gas, transport, props);
  const compare = new NusseltCompareService(numbers, dimProps, fluidResolve, poolRange);
  const calc = new DimensionlessCalculationService(numbers, dimProps, fluidResolve, compare, poolRange);
  const wall = new LeidenfrostPropsService(props, new MetalThermalService());
  const gate = leidenfrostGate(props);
  return new HtcRegimeHintService(
    chf,
    poolRange,
    gate,
    new KobaskoNucleateWindowService(calc, poolFilm, wall),
    boilingCurve(),
  );
}

const water = (extra: Partial<DimensionlessInputDto>): DimensionlessInputDto => ({
  geometry: FlowGeometry.VERTICAL_PLATE,
  dimensions: { b: 0.4 },
  compoundId: 'water',
  phase: FluidPhase.Liquid,
  T_fluid_K: 373.15,
  P_Pa: 101325,
  surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: SurfaceMaterialKind.Metal },
  ...extra,
} as DimensionlessInputDto);

describe('HtcRegimeHintService', () => {
  it('names condensation when a vapour surface is colder than the vapour and Tsat', () => {
    const hint = hintService().forFluid({
      geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
      dimensions: { b: 0.5 },
      fluid: 'H2O',
      T_fluid_K: 400,
      T_surface_K: 350,
      P_Pa: 101325,
    } as DimensionlessInputDto);
    expect(hint.regime).toBe(HtcHintRegime.Condensation);
  });

  it('names convection when liquid water is below boiling', () => {
    const hint = hintService().forFluid(water({ T_fluid_K: 350, T_surface_K: 340 }));
    expect(hint.regime).toBe(HtcHintRegime.Convection);
  });

  it('names water nucleate boiling between T_II and Leidenfrost at 1 atm', () => {
    const hint = hintService().forFluid(water({
      T_fluid_K: 353.15,
      T_surface_K: 385,
      surface: { wallCompoundId: 'aluminum' },
    }));
    expect(hint.nucleateMinimumTemperature_K).toBeGreaterThan(hint.boilingTemperature_K!);
    expect(hint.nucleateMaximumTemperature_K).toBeGreaterThan(hint.boilingTemperature_K!);
    expect(hint.regime).toBe(HtcHintRegime.Nucleate);
    expect(hint.leidenfrostTemperature_K).toBeGreaterThan(385);
    expect(hint.q_crit_W_m2).toBeGreaterThan(0);
    expect(hint.q_crit_method).toBe('lienhard-dhir');
    expect(hint.leidenfrostMethod).toBeDefined();
    expect(hint.criticalMethod).toBeDefined();
    expect(hint.criticalTemperature_K).toBeGreaterThan(385);
    expect(hint.criticalTemperature_K).toBeLessThan(hint.leidenfrostTemperature_K!);
  });

  it('notes the CHF data limits only when the wall is above boiling', () => {
    const service = hintService();
    const cold = service.forFluid(water({ T_fluid_K: 293.15, T_surface_K: 385 })).notes.join(' ');
    expect(cold).toContain('above the 72 K');
    expect(cold).toContain('a large plate.');
    const warm = service.forFluid(water({ T_fluid_K: 333.15, T_surface_K: 385 })).notes.join(' ');
    expect(warm).not.toContain('above the 72 K');
    expect(warm).toContain('measured on horizontal wires');
    const noBoiling = service.forFluid(water({ T_fluid_K: 293.15, T_surface_K: 323.15 })).notes.join(' ');
    expect(noBoiling).not.toContain('measured on horizontal wires');
  });

  it('leaves out the wire note for a cylinder inside the tested diameters', () => {
    const wire = { geometry: FlowGeometry.HORIZONTAL_CYLINDER, dimensions: { a: 0.001 } };
    const hint = hintService().forFluid(water({ ...wire, T_fluid_K: 333.15, T_surface_K: 385 }));
    expect(hint.q_crit_W_m2).toBeGreaterThan(0);
    expect(hint.notes.join(' ')).not.toContain('measured on horizontal wires');
  });

  it('names convection while the water wall is still below T_II', () => {
    const service = hintService();
    const probe = service.forFluid(water({ T_fluid_K: 353.15, T_surface_K: 385 }));
    const T_II = probe.nucleateMinimumTemperature_K!;
    const hint = service.forFluid(water({
      T_fluid_K: 353.15,
      T_surface_K: 0.5 * (probe.boilingTemperature_K! + T_II),
    }));
    expect(hint.regime).toBe(HtcHintRegime.Convection);
  });

  it('leaves the wall unnamed past T_I and still gives the curve coefficient', () => {
    const hint = hintService().forFluid(water({
      T_fluid_K: 293.15,
      T_surface_K: 800,
      surface: { wallClass: LeidenfrostWallClass.Stainless, wallCompoundId: 'aisi_304' },
    }));
    expect(hint.nucleateMaximumTemperature_K).toBeLessThan(800);
    expect(hint.regime).toBeNull();
    expect(hint.boilingCurve!.h_W_m2K).toBeGreaterThan(0);
    expect(hint.criticalTemperature_K).toBeLessThan(800);
    expect(hint.q_crit_W_m2).toBeGreaterThan(0);
    expect(hint.q_crit_method).toBe('lienhard-dhir');
  });

  it('names Kalinin (60) for the peak flux of boiling water on copper', () => {
    const hint = hintService().forFluid(water({
      T_fluid_K: 373.15,
      T_surface_K: 400,
      surface: { wallCompoundId: 'copper' },
    }));
    expect(hint.q_crit_method).toBe('kalinin-1987-flux');
    expect(hint.q_crit_W_m2! / 1e6).toBeCloseTo(0.84, 1);
  });

  it('names water film boiling above the Leidenfrost temperature', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 700,
      surface: { wallCompoundId: 'aluminum' },
    }));
    expect(hint.leidenfrostTemperature_K).toBeLessThan(700);
    expect(hint.regime).toBe(HtcHintRegime.Film);
  });

  it('leaves oil unnamed when no cooling curve is supplied', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 400,
      surface: { liquidKind: LeidenfrostLiquidKind.Oil },
    }));
    expect(hint.regime).toBeNull();
    expect(hint.notes.join(' ')).toMatch(/Measured curve required/i);
  });

  it('leaves a salt solution unnamed for Leidenfrost', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 400,
      surface: { liquidKind: LeidenfrostLiquidKind.Salt },
    }));
    expect(hint.regime).toBeNull();
    expect(hint.notes.join(' ')).toMatch(/salt solution/i);
  });

  it('names acetone nucleate boiling when wall properties are supplied', () => {
    const hint = hintService().forFluid({
      geometry: FlowGeometry.VERTICAL_PLATE,
      dimensions: { b: 0.4 },
      compoundId: 'acetone',
      phase: FluidPhase.Liquid,
      T_fluid_K: 329.15,
      T_surface_K: 340,
      P_Pa: 101325,
      surface: { wallCompoundId: 'aluminum' },
    } as DimensionlessInputDto);
    expect(hint.leidenfrostTemperature_K).toBeGreaterThan(340);
    expect(hint.regime).toBe(HtcHintRegime.Nucleate);
  });

  it('does not name nucleate versus film when Leidenfrost is unavailable', () => {
    const service = hintService();
    const bare = {
      geometry: FlowGeometry.VERTICAL_PLATE,
      dimensions: { b: 0.4 },
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 373.15,
      P_Pa: 200000,
      surface: { liquidKind: LeidenfrostLiquidKind.Oil },
    } as DimensionlessInputDto;
    const probe = service.forFluid({ ...bare, T_surface_K: 430 });
    const hint = service.forFluid({
      ...bare,
      T_surface_K: probe.nucleateMinimumTemperature_K! + 2,
    });
    expect(hint.regime).toBeNull();
    expect(hint.missingBoundaries.join(' ')).toMatch(/Leidenfrost/i);
  });

  it('leaves the regime unnamed when surface temperature is missing', () => {
    const hint = hintService().forFluid(water({}));
    expect(hint.regime).toBeNull();
    expect(hint.missingBoundaries.join(' ')).toMatch(/Surface temperature/i);
  });

  it('names convection for a gas whose surface is not condensing', () => {
    const hint = hintService().forFluid({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'N2',
      T_fluid_K: 400,
      T_surface_K: 350,
      P_Pa: 101325,
    } as DimensionlessInputDto);
    expect(hint.regime).toBe(HtcHintRegime.Convection);
  });

  it('reports an unknown salt threshold and still names solution convection', () => {
    const hint = hintService().forSolution({
      temperatureK: 293.15,
      T_surface_K: 313.15,
      boilingTemperature_K: 373.15,
    });
    expect(hint.regime).toBe(HtcHintRegime.Convection);
    expect(hint.missingBoundaries.join(' ')).toMatch(/threshold is unknown/i);
  });

  it('names solution nucleate inside the Rohsenow CHF window and lists the ceiling', () => {
    const hint = hintService().forSolution({
      temperatureK: 293.15,
      T_surface_K: 385,
      boilingTemperature_K: 375.32,
      nucleateMaximumTemperature_K: 398.4,
      criticalTemperature_K: 398.4,
      q_crit_W_m2: 1.1e6,
      q_min_W_m2: 1.8e4,
    });
    expect(hint.regime).toBe(HtcHintRegime.Nucleate);
    expect(hint.nucleateMaximumTemperature_K).toBe(398.4);
    expect(hint.q_crit_W_m2).toBe(1.1e6);
    expect(hint.missingBoundaries.join(' ')).not.toMatch(/Critical heat flux/i);
  });
});
