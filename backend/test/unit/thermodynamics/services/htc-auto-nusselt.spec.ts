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
import { BadRequestException } from '@nestjs/common';

describe('HTC Auto nusselt paths', () => {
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

  it('uses G1 Auto for transitional pipe flow when L is supplied', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05, L: 2 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.4,
    });
    expect(res.Re).toBeGreaterThan(2300);
    expect(res.Re).toBeLessThan(3000);
    expect(res.correlation).toBe(CorrelationName.GnielinskiTurbulent);
    expect(res.Nu).toBeGreaterThan(0);
  });

  it('accepts the retired vdi_g1_transitional preferred key', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05, L: 2 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.4,
      preferredCorrelation: 'vdi_g1_transitional' as never,
    });
    expect(res.correlation).toBe(CorrelationName.GnielinskiTurbulent);
    expect(res.preferredUsed).toBe(true);
  });

  it('refuses G1 Auto when pipe length L is missing', () => {
    expect(() => service.nusselt({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.4,
    })).toThrow(BadRequestException);
  });

  it('uses packed-bed G9 Auto and helical-coil G3 Auto', () => {
    const bed = service.nusselt({
      geometry: FlowGeometry.PACKED_BED,
      dimensions: { a: 0.01, epsilon: 0.4 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.5,
    });
    expect(bed.correlation).toBe(CorrelationName.VdiG9PackedBed);
    expect(bed.Nu).toBeGreaterThan(2);

    const coil = service.nusselt({
      geometry: FlowGeometry.HELICAL_COIL,
      dimensions: { D: 0.02, D_c: 0.4 },
      fluid: 'air',
      T_fluid_K: 300,
      T_surface_K: 320,
      w_m_s: 1,
    });
    expect(coil.correlation).toBe(CorrelationName.VdiG3Coil);
    expect(coil.Nu).toBeGreaterThan(0);
  });

  it('refuses Auto for an elliptical cylinder and still evaluates a preferred key', () => {
    expect(() => service.nusselt({
      geometry: FlowGeometry.ELLIPTICAL_CYLINDER,
      dimensions: { a: 0.02, b: 0.01 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 5,
    })).toThrow(BadRequestException);

    const preferred = service.nusselt({
      geometry: FlowGeometry.ELLIPTICAL_CYLINDER,
      dimensions: { a: 0.02, b: 0.01 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 5,
      preferredCorrelation: CorrelationName.EllipticalCylinderOwen,
    });
    expect(preferred.correlation).toBe(CorrelationName.EllipticalCylinderOwen);
    expect(preferred.Nu).toBeGreaterThan(0);
  });

  it('lets a flowing vertical cylinder leave the Churchill–Chu Nusselt number', () => {
    const still = service.nusselt({
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      dimensions: { a: 0.05, b: 0.4 },
      fluid: 'air',
      T_fluid_K: 300,
      T_surface_K: 330,
      w_m_s: 0,
    });
    const flowing = service.nusselt({
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      dimensions: { a: 0.05, b: 0.4 },
      fluid: 'air',
      T_fluid_K: 300,
      T_surface_K: 330,
      w_m_s: 15,
    });
    expect(still.correlation).toBe(CorrelationName.ChurchillChu);
    expect(flowing.Nu).not.toBeCloseTo(still.Nu, 3);
    expect(flowing.Re).toBeGreaterThan(still.Re);
  });

  it('lets a flowing horizontal plate leave the McAdams Nusselt number', () => {
    const still = service.nusselt({
      geometry: FlowGeometry.HORIZONTAL_PLATE_HOT_UP,
      dimensions: { a: 0.4, b: 0.2 },
      fluid: 'air',
      T_fluid_K: 300,
      T_surface_K: 330,
      w_m_s: 0,
    });
    const flowing = service.nusselt({
      geometry: FlowGeometry.HORIZONTAL_PLATE_HOT_UP,
      dimensions: { a: 0.4, b: 0.2 },
      fluid: 'air',
      T_fluid_K: 300,
      T_surface_K: 330,
      w_m_s: 15,
    });
    expect(still.correlation).toBe(CorrelationName.McAdamsHotUp);
    expect(flowing.Nu).not.toBeCloseTo(still.Nu, 3);
    expect(flowing.Re).toBeGreaterThan(0);
  });

  it('uses Hausen on the trapezoidal hydraulic diameter for laminar Auto', () => {
    const dims = { a: 0.04, b: 0.08, c: 0.03, L: 2 };
    const area = ((dims.a + dims.b) / 2) * dims.c;
    const perimeter = dims.a + dims.b + 2 * Math.sqrt(dims.c ** 2 + ((dims.b - dims.a) / 2) ** 2);
    const Dh = (4 * area) / perimeter;
    const trap = service.nusselt({
      geometry: FlowGeometry.DUCT_TRAPEZOIDAL,
      dimensions: dims,
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.2,
    });
    const pipe = service.nusselt({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: Dh / 2, L: dims.L },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.2,
    });
    expect(trap.correlation).toBe(CorrelationName.Mills);
    expect(trap.Re).toBeLessThan(2300);
    expect(trap.Re).toBeCloseTo(pipe.Re, 8);
    expect(trap.Nu).toBeCloseTo(pipe.Nu, 8);
    expect(trap.h_W_m2K).toBeGreaterThan(0);
  });

  it('uses Hausen on the scalene hydraulic diameter for laminar Auto', () => {
    const dims = { a: 0.03, b: 0.04, c: 0.05, L: 2 };
    const s = (dims.a + dims.b + dims.c) / 2;
    const area = Math.sqrt(s * (s - dims.a) * (s - dims.b) * (s - dims.c));
    const Dh = (4 * area) / (dims.a + dims.b + dims.c);
    const scalene = service.nusselt({
      geometry: FlowGeometry.DUCT_TRIANGULAR_SCALENE,
      dimensions: dims,
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.2,
    });
    const pipe = service.nusselt({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: Dh / 2, L: dims.L },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.2,
    });
    expect(scalene.correlation).toBe(CorrelationName.Mills);
    expect(scalene.Re).toBeLessThan(2300);
    expect(scalene.Re).toBeCloseTo(pipe.Re, 8);
    expect(scalene.Nu).toBeCloseTo(pipe.Nu, 8);
    expect(scalene.h_W_m2K).toBeGreaterThan(0);
  });

  it('reads d_jet on single-jet Auto', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.IMPINGING_JET_SINGLE,
      dimensions: { d_jet: 0.01, H: 0.05, r: 0.04 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 20,
    });
    expect(res.correlation).toBe(CorrelationName.MartinJetSingle);
    expect(res.Nu).toBeGreaterThan(0);
  });
});
