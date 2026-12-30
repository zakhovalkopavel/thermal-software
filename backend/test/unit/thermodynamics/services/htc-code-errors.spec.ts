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
import { ChannelGeometryHelper } from '../../../../src/modules/thermodynamics/utils/channel-geometry';
import { FilmBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/film-boiling-correlations';
import { pipeDuctNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/pipe-duct.nu';
import { naturalConvectionNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/natural-convection.nu';
import { PHYSICAL_CONSTANTS } from '../../../../src/common/thermal/constants/physical.constants';

describe('HTC code errors found against the handbooks', () => {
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

  it('keeps the latent heat under the root of Isachenko (13.26)', () => {
    const props = {
      lambda_v: 0.033, rho_v: 0.4, rho_l: 958, mu_v: 1.7e-5,
      g_m_s2: 9.80665, deltaT_K: 200, h_fg: 2.257e6, Cp_v: 2000,
      T_wall_K: 573.15, T_sat_K: 373.15, T_film_K: 473.15,
    };
    const h = 0.1;
    const expected = 0.943 * Math.pow(
      (props.lambda_v ** 3 * props.rho_v * props.h_fg * props.g_m_s2 * (props.rho_l - props.rho_v))
        / (props.mu_v * props.deltaT_K * h),
      0.25,
    );
    const alpha = FilmBoilingCorrelations.isachenko(props, h);
    expect(alpha).toBeCloseTo(expected, 8);
    expect(alpha).toBeGreaterThan(100);
  });

  it('uses the Fanning friction factor in the Webb rough-duct key', () => {
    const re = 5e4;
    const pr = 0.7;
    const fDarcy = 0.316 * Math.pow(re, -0.25);
    expect(pipeDuctNu.webbEckertGoldstein(re, pr, 0, 0.05))
      .toBeCloseTo((fDarcy / 8) * re * Math.pow(pr, 1 / 3), 8);
  });

  it('builds hydraulic diameters for scalene, ribbed, corrugated and mixed geometries', () => {
    const length = (g: FlowGeometry, d: object) => ChannelGeometryHelper.characteristicLength(g, d);
    expect(length(FlowGeometry.DUCT_TRIANGULAR_SCALENE, { a: 3, b: 4, c: 5 })).toBeCloseTo(2, 10);
    expect(length(FlowGeometry.RIBBED_CHANNEL, { a: 0.04, b: 0.02 })).toBeCloseTo(0.08 / 3, 10);
    expect(length(FlowGeometry.RIBBED_CHANNEL, { a: 0.02 })).toBeCloseTo(0.04, 10);
    expect(length(FlowGeometry.CORRUGATED_PIPE, { a: 0.02, L: 3 })).toBeCloseTo(0.04, 10);
    expect(length(FlowGeometry.MIXED_PIPE_VERTICAL, { a: 0.02 })).toBeCloseTo(0.04, 10);
    expect(() => length(FlowGeometry.DUCT_TRIANGULAR_SCALENE, { a: 1, b: 1, c: 5 })).toThrow(/triangle/);
  });

  it('does not take a cross-section side as the streamwise length', () => {
    const dims = { a: 3, b: 4, c: 5 };
    expect(ChannelGeometryHelper.streamLength(FlowGeometry.DUCT_TRIANGULAR_SCALENE, dims)).toBeUndefined();
    expect(ChannelGeometryHelper.streamLength(FlowGeometry.DUCT_TRAPEZOIDAL, dims)).toBeUndefined();
    expect(ChannelGeometryHelper.streamLength(FlowGeometry.PIPE_CIRCULAR, dims)).toBe(5);
  });

  it('feeds the hydraulic diameter to square-duct correlations', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.DUCT_SQUARE, dimensions: { a: 0.02, L: 1 },
      fluid: 'air', T_fluid_K: 300, w_m_s: 1,
    });
    expect(res.correlation).toBe(CorrelationName.DuctLaminarDeveloped);
    expect(res.Nu).toBeCloseTo(2.978, 2);
  });

  it('uses the coil tube diameter in Seban–McLaughlin', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.HELICAL_COIL, dimensions: { D: 0.02, D_c: 0.4 },
      fluid: 'air', T_fluid_K: 300, w_m_s: 1,
      preferredCorrelation: CorrelationName.SebanMcLaughlin,
    });
    expect(res.Nu).toBeCloseTo(0.036 * res.Re ** 0.5 * res.Pr ** 0.43 * (0.02 / 0.4) ** 0.1, 8);
  });

  it('takes liquid β from density, not from the ideal-gas law', () => {
    const input = {
      geometry: FlowGeometry.VERTICAL_PLATE, dimensions: { b: 0.5 },
      fluid: 'water', phase: FluidPhase.Liquid, T_hot_K: 330, T_cold_K: 310,
    };
    const res = service.grashof(input);
    const nu = res.resolvedFluid!.nu_m2s;
    const beta = res.value * nu * nu / (PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 * 20 * 0.5 ** 3);
    // Water near 320 K: β ≈ 4.4e-4 1/K; the ideal-gas 1/T would give 3.1e-3.
    expect(beta).toBeGreaterThan(3e-4);
    expect(beta).toBeLessThan(6e-4);
    expect(service.rayleigh(input).value).toBeGreaterThan(res.value);

    const natural = service.nusselt({
      geometry: FlowGeometry.VERTICAL_PLATE, dimensions: { b: 0.5 },
      fluid: 'water', phase: FluidPhase.Liquid, T_fluid_K: 310, T_surface_K: 330,
    });
    expect(natural.Gr).toBeCloseTo(
      PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 * beta * 20 * 0.5 ** 3
        / service.prandtl({ fluid: 'water', phase: FluidPhase.Liquid, T_fluid_K: 310 }).resolvedFluid!.nu_m2s ** 2,
      -3,
    );
  });

  it('does not let a concentric gap transfer less than conduction, and refers h to the inner surface', () => {
    expect(naturalConvectionNu.raithbyHollandsCylinders(1, 0.7)).toBe(1);
    expect(naturalConvectionNu.raithbyHollandsSpheres(0.1, 0.7)).toBe(1);

    const base = { fluid: 'air', T_fluid_K: 300, T_surface_K: 300.001, dimensions: { a: 0.02, b: 0.04 } };
    const cylinder = service.nusselt({ ...base, geometry: FlowGeometry.CONCENTRIC_CYLINDERS });
    const sphere = service.nusselt({ ...base, geometry: FlowGeometry.CONCENTRIC_SPHERES });
    const lambda = service.resolveDimensionlessProperties({
      ...base, geometry: FlowGeometry.CONCENTRIC_CYLINDERS,
    }).lambda;
    expect(cylinder.Nu).toBe(1);
    expect(cylinder.h_W_m2K).toBeCloseTo(lambda / (0.02 * Math.log(2)), 8);
    expect(sphere.h_W_m2K).toBeCloseTo(lambda / (0.02 * 0.02 / 0.04), 8);
  });

  it('flags a rough flat plate as evaluated with a smooth-plate correlation', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.FLAT_PLATE_ROUGH, dimensions: { c: 1 },
      fluid: 'air', T_fluid_K: 300, w_m_s: 5,
    });
    expect(res.rangeValid).toBe(false);
    expect(res.warning).toMatch(/roughness is not modelled/);
  });

  it('keeps MacGregor–Emery at or above conduction', () => {
    expect(naturalConvectionNu.macGregorEmery(100, 0.7, { a: 0.1, b: 0.5 })).toBe(1);
  });
});
