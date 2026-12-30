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
import { Species } from '../../../../src/modules/thermodynamics/enums/species.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';
import { CONDENSATION } from '../../../../src/modules/thermodynamics/constants/condensation.constants';
import { specialNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/special.nu';
import { CondensationFilmReynolds } from '../../../../src/modules/thermodynamics/utils/condensation-film-reynolds';
import { CondensationFilmProps } from '../../../../src/modules/thermodynamics/types/condensation-film-props.type';

describe('DimensionlessCalculationService', () => {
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

  describe('resolveFluid', () => {
    it('resolves named air at 300 K', () => {
      const fluid = service.resolveFluid({ fluid: 'air', T_fluid_K: 300 });
      expect(fluid).not.toBeNull();
      expect(fluid!.rho_kg_m3).toBeGreaterThan(1);
      expect(fluid!.mu_Pa_s).toBeGreaterThan(1e-5);
      expect(fluid!.Cp_J_kgK).toBeGreaterThan(900);
      expect(fluid!.lambda).toBeGreaterThan(0.02);
      expect(fluid!.nu_m2s).toBeCloseTo(fluid!.mu_Pa_s / fluid!.rho_kg_m3, 10);
    });

    it('resolves a mole-fraction mixture', () => {
      const fluid = service.resolveFluid({
        fluid: 'gas_mix',
        T_fluid_K: 300,
        composition: { [Species.N2]: 0.79, [Species.O2]: 0.21 },
      });
      expect(fluid).not.toBeNull();
      expect(fluid!.rho_kg_m3).toBeGreaterThan(1);
    });

    it('returns null when T is missing or non-positive', () => {
      expect(service.resolveFluid({ fluid: 'air' })).toBeNull();
      expect(service.resolveFluid({ fluid: 'air', T_fluid_K: 0 })).toBeNull();
    });

    it('returns null for unknown fluid without composition', () => {
      expect(service.resolveFluid({ fluid: 'unobtainium', T_fluid_K: 300 })).toBeNull();
    });

    it('resolves liquid water via compoundId with liquid density and high Pr', () => {
      const fluid = service.resolveFluid({
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 298.15,
        P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
      });
      expect(fluid).not.toBeNull();
      expect(fluid!.rho_kg_m3).toBeGreaterThan(990);
      expect(fluid!.mu_Pa_s).toBeGreaterThan(5e-4);
      expect(fluid!.lambda).toBeGreaterThan(0.5);
      const Pr = (fluid!.mu_Pa_s * fluid!.Cp_J_kgK) / fluid!.lambda;
      expect(Pr).toBeGreaterThan(5);
    });

    it('resolves liquid water via fluid H2O alias', () => {
      const fluid = service.resolveFluid({
        fluid: 'H2O',
        phase: FluidPhase.Liquid,
        T_fluid_K: 298.15,
      });
      expect(fluid).not.toBeNull();
      expect(fluid!.rho_kg_m3).toBeGreaterThan(990);
    });

    it('rejects liquid gas_mix', () => {
      expect(
        service.resolveFluid({
          fluid: 'gas_mix',
          phase: FluidPhase.Liquid,
          T_fluid_K: 300,
          composition: { [Species.N2]: 1 },
        }),
      ).toBeNull();
    });
  });

  describe('scalar endpoints', () => {
    const pipe = {
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'air',
      T_fluid_K: 300,
      P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
    };

    it('reynolds returns Re and resolved fluid', () => {
      const res = service.reynolds({ ...pipe, w_m_s: 5 });
      expect(res.symbol).toBe('Re');
      expect(res.value).toBeGreaterThan(1000);
      expect(res.L_m).toBeCloseTo(0.1, 12); // a is radius → L = 2a
      expect(res.resolvedFluid?.rho_kg_m3).toBeGreaterThan(0);
    });

    it('prandtl returns air-like Pr near 0.7', () => {
      const res = service.prandtl({
        fluid: 'air',
        T_fluid_K: 300,
      });
      expect(res.symbol).toBe('Pr');
      expect(res.value).toBeGreaterThan(0.6);
      expect(res.value).toBeLessThan(0.9);
    });

    it('grashof and rayleigh are positive for heated pipe', () => {
      const gr = service.grashof({
        ...pipe,
        T_hot_K: 350,
        T_cold_K: 300,
      });
      const ra = service.rayleigh({
        ...pipe,
        T_hot_K: 350,
        T_cold_K: 300,
      });
      expect(gr.symbol).toBe('Gr');
      expect(ra.symbol).toBe('Ra');
      expect(gr.value).toBeGreaterThan(0);
      expect(ra.value).toBeGreaterThan(gr.value * 0.5);
    });
  });

  describe('nusselt / resolveDimensionlessProperties', () => {
    it('nusselt returns Re, Pr, Nu for forced convection in a pipe', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.PIPE_CIRCULAR,
        dimensions: { a: 0.05 },
        fluid: 'air',
        T_fluid_K: 300,
        w_m_s: 8,
      });
      expect(res.Re).toBeGreaterThan(1000);
      expect(res.Pr).toBeGreaterThan(0.5);
      expect(res.Nu).toBeGreaterThan(0);
      expect(res.correlation).toBeTruthy();
    });

    it('nusselt returns finite Nu and h for liquid water in a pipe', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.PIPE_CIRCULAR,
        dimensions: { a: 0.01 },
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 300,
        T_surface_K: 320,
        w_m_s: 0.5,
      });
      expect(res.Pr).toBeGreaterThan(5);
      expect(res.Re).toBeGreaterThan(0);
      expect(res.Nu).toBeGreaterThan(0);
      expect(Number.isFinite(res.Nu)).toBe(true);
      expect(res.h_W_m2K).toBeGreaterThan(0);
    });

    it('keeps a liquid pack when the wall is above boiling and the bath is still liquid', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.PIPE_CIRCULAR,
        dimensions: { a: 0.05 },
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 293.15,
        T_surface_K: 385,
        w_m_s: 0,
      });
      expect(res.Nu).toBeGreaterThan(0);
    });

    it('refuses liquid water whose bath is outside the liquid window', () => {
      expect(() =>
        service.nusselt({
          geometry: FlowGeometry.PIPE_CIRCULAR,
          dimensions: { a: 0.01 },
          compoundId: 'water',
          phase: FluidPhase.Liquid,
          T_fluid_K: 250,
          T_surface_K: 270,
          w_m_s: 0.5,
        }),
      ).toThrow(/not liquid/);
      expect(() =>
        service.nusselt({
          geometry: FlowGeometry.POOL_BOILING,
          compoundId: 'water',
          phase: FluidPhase.Liquid,
          T_fluid_K: 400,
          T_surface_K: 420,
          w_m_s: 0,
        }),
      ).toThrow(/not liquid/);
    });

    it('throws when fluid cannot be resolved', () => {
      expect(() =>
        service.nusselt({
          geometry: FlowGeometry.PIPE_CIRCULAR,
          dimensions: { a: 0.05 },
          fluid: 'unobtainium',
          T_fluid_K: 300,
          w_m_s: 1,
        }),
      ).toThrow(/Cannot resolve fluid properties/);
    });

    it('sets Gr/Ra when surface temperature is provided', () => {
      const resolved = service.resolveDimensionlessProperties({
        geometry: FlowGeometry.PIPE_CIRCULAR,
        dimensions: { a: 0.05 },
        fluid: 'air',
        T_fluid_K: 300,
        T_surface_K: 400,
        w_m_s: 0,
      });
      expect(resolved.Gr).toBeGreaterThan(0);
      expect(resolved.Ra).toBeCloseTo(resolved.Gr * resolved.Pr, 6);
      expect(resolved.Re).toBe(0);
    });

    it('nusselt condensation vertical plate — water auto yields finite Nu and h', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
        dimensions: { b: 0.05 },
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 373.15,
        T_surface_K: 363.15,
        P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
        w_m_s: 0,
      });
      expect(res.Nu).toBeGreaterThan(0);
      expect(Number.isFinite(res.Nu)).toBe(true);
      expect(res.h_W_m2K).toBeGreaterThan(0);
      expect([
        CorrelationName.NusseltCondensation,
        CorrelationName.KutateladzeCondensation,
      ]).toContain(res.correlation);
    });

    it('nusselt condensation horizontal tube — water auto', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.CONDENSATION_HORIZONTAL_TUBE,
        dimensions: { a: 0.025 },
        fluid: 'H2O',
        phase: FluidPhase.Liquid,
        T_fluid_K: 373.15,
        T_surface_K: 363.15,
        w_m_s: 0,
      });
      expect(res.Nu).toBeGreaterThan(50);
      expect(res.correlation).toBe(CorrelationName.NusseltCondensation);
      expect(res.h_W_m2K).toBeGreaterThan(0);
    });

    it('condensation override-only path (non-water fluid identity)', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
        dimensions: { b: 0.05 },
        fluid: 'N2',
        T_fluid_K: 350,
        T_surface_K: 340,
        w_m_s: 0,
        condensation: {
          rho_l: 960,
          rho_v: 0.6,
          mu_l: 2.8e-4,
          lambda_l: 0.68,
          Cp_l: 4217,
          h_fg: 2.26e6,
        },
      });
      expect(res.Nu).toBeGreaterThan(0);
      expect(res.correlation).toBeTruthy();
    });

    it('condensation incomplete film props throw BadRequest', () => {
      expect(() =>
        service.nusselt({
          geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
          dimensions: { b: 0.3 },
          fluid: 'N2',
          T_fluid_K: 350,
          T_surface_K: 340,
          condensation: { rho_l: 960 },
        }),
      ).toThrow(/Incomplete condensation film properties/);
    });

    it('condensation rejects T_sat <= T_wall', () => {
      expect(() =>
        service.nusselt({
          geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
          dimensions: { b: 0.3 },
          compoundId: 'water',
          phase: FluidPhase.Liquid,
          T_fluid_K: 350,
          T_surface_K: 360,
        }),
      ).toThrow(/T_sat > T_wall/);
    });

    it('auto-selects Labuntsov when Re_δ exceeds 1800 on a tall plate', () => {
      const dims = { b: 8 };
      const dto = {
        geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
        dimensions: dims,
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 373.15,
        T_surface_K: 333.15,
        w_m_s: 0,
      };
      const film = service.resolveDimensionlessProperties(dto).condensationFilm!;
      const NuLam = specialNu.nusseltCondensation(
        film, dims.b, FlowGeometry.CONDENSATION_VERTICAL_PLATE,
      );
      const Re_delta = CondensationFilmReynolds.fromNusselt(NuLam, film);
      expect(Re_delta).toBeGreaterThan(CONDENSATION.turbulentReMin);
      const res = service.nusselt(dto);
      expect(res.correlation).toBe(CorrelationName.LabuntsovCondensation);
      expect(res.Nu).toBeGreaterThan(0);
    });

    it('auto-selects Kutateladze in the wavy band', () => {
      const dims = { b: 0.4 };
      const dto = {
        geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
        dimensions: dims,
        fluid: 'N2' as const,
        T_fluid_K: 350,
        T_surface_K: 340,
        w_m_s: 0,
        condensation: {
          rho_l: 960,
          rho_v: 0.6,
          mu_l: 2.8e-4,
          lambda_l: 0.68,
          Cp_l: 4217,
          h_fg: 2.26e6,
        },
      };
      const film = service.resolveDimensionlessProperties(dto).condensationFilm!;
      const NuLam = specialNu.nusseltCondensation(
        film, dims.b, FlowGeometry.CONDENSATION_VERTICAL_PLATE,
      );
      const Re_delta = CondensationFilmReynolds.fromNusselt(NuLam, film);
      expect(Re_delta).toBeGreaterThan(CONDENSATION.waveFreeReMax);
      expect(Re_delta).toBeLessThanOrEqual(CONDENSATION.turbulentReMin);
      const res = service.nusselt(dto);
      expect(res.correlation).toBe(CorrelationName.KutateladzeCondensation);
    });

    it('non-condensation pipe path unchanged for air', () => {
      const res = service.nusselt({
        geometry: FlowGeometry.PIPE_CIRCULAR,
        dimensions: { a: 0.05 },
        fluid: 'air',
        T_fluid_K: 300,
        w_m_s: 8,
      });
      expect(res.Nu).toBeGreaterThan(0);
      expect(res.correlation).not.toMatch(/condensation/);
    });
  });
});

describe('specialNu condensation formulas', () => {
  const film: CondensationFilmProps = {
    rho_l: 960,
    rho_v: 0.6,
    mu_l: 2.8e-4,
    lambda_l: 0.68,
    Cp_l: 4217,
    h_fg: 2.26e6,
    T_sat_K: 373.15,
    T_wall_K: 363.15,
    deltaT_K: 10,
    g_m_s2: 9.81,
  };
  const L = 0.5;

  it('nusseltCondensation plate matches Incropera closed form', () => {
    const hfgPrime = film.h_fg + CONDENSATION.hfgSensibleFactor * film.Cp_l * film.deltaT_K;
    const bracket =
      film.rho_l * (film.rho_l - film.rho_v) * film.g_m_s2 * hfgPrime * Math.pow(L, 3)
      / (film.mu_l * film.lambda_l * film.deltaT_K);
    const expected = CONDENSATION.nusseltPlateCoeff * Math.pow(bracket, 0.25);
    expect(
      specialNu.nusseltCondensation(film, L, FlowGeometry.CONDENSATION_VERTICAL_PLATE),
    ).toBeCloseTo(expected, 10);
  });

  it('nusseltCondensation tube uses 0.729 coefficient', () => {
    const D = 0.05;
    const plate = specialNu.nusseltCondensation(film, D, FlowGeometry.CONDENSATION_VERTICAL_PLATE);
    const tube = specialNu.nusseltCondensation(film, D, FlowGeometry.CONDENSATION_HORIZONTAL_TUBE);
    expect(tube / plate).toBeCloseTo(
      CONDENSATION.nusseltTubeCoeff / CONDENSATION.nusseltPlateCoeff,
      10,
    );
  });

  it('kutateladzeCondensation matches Incropera Nu* at Re_δ = 500', () => {
    const Re_delta = 500;
    const { kutateladze: k } = CONDENSATION;
    const Nu_star = Re_delta / (k.denomA * Math.pow(Re_delta, k.denomReExponent) - k.denomB);
    const nu = film.mu_l / film.rho_l;
    const L_star = Math.pow((nu * nu) / film.g_m_s2, 1 / 3);
    expect(specialNu.kutateladzeCondensation(film, Re_delta, L)).toBeCloseTo(
      Nu_star * (L / L_star),
      10,
    );
  });

  it('labuntsovCondensation matches Incropera Nu* at Re_δ = 2000', () => {
    const Re_delta = 2000;
    const Pr_l = (film.mu_l * film.Cp_l) / film.lambda_l;
    const { labuntsov: lb } = CONDENSATION;
    const Nu_star =
      Re_delta
      / (lb.denomA + lb.denomB * Math.pow(Pr_l, lb.prExponent)
        * (Math.pow(Re_delta, lb.reExponent) - lb.reOffset));
    const nu = film.mu_l / film.rho_l;
    const L_star = Math.pow((nu * nu) / film.g_m_s2, 1 / 3);
    expect(specialNu.labuntsovCondensation(film, Re_delta, L)).toBeCloseTo(
      Nu_star * (L / L_star),
      10,
    );
  });

  it('nusseltCondensationWaveFree matches Nu* = 1.47·Re^(-1/3)', () => {
    const Re_delta = 20;
    const Nu_star = CONDENSATION.waveFree.coeff
      * Math.pow(Re_delta, CONDENSATION.waveFree.reExponent);
    const nu = film.mu_l / film.rho_l;
    const L_star = Math.pow((nu * nu) / film.g_m_s2, 1 / 3);
    expect(specialNu.nusseltCondensationWaveFree(film, Re_delta, L)).toBeCloseTo(
      Nu_star * (L / L_star),
      10,
    );
  });
});
