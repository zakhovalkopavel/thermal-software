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
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { ChfGeometry } from '../../../../src/modules/thermodynamics/enums/chf-geometry.enum';
import { FilmBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/film-boiling-correlations';
import { CHF } from '../../../../src/modules/thermodynamics/constants/chf.constants';

describe('HTC Rohsenow methods', () => {
  let service: DimensionlessCalculationService;
  let chf: ChfService;
  let films: FilmBoilingFilmService;

  const water = {
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_fluid_K: 373.15,
    P_Pa: 101325,
    w_m_s: 0,
  };

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    const numbers = new DimensionlessNumbersService();
    const compoundFluidProps = new CompoundFluidPropsService(gasProps, transport);
    films = new FilmBoilingFilmService(compoundFluidProps);
    const props = new DimensionlessPropsService(
      numbers,
      new CondensationFilmService(compoundFluidProps),
      new PoolBoilingFilmService(compoundFluidProps),
      films,
      new FlowBoilingFilmService(compoundFluidProps),
      new FluidizedBedFilmService(compoundFluidProps, new SolidPropertyService()),
    );
    const fluidResolve = new FluidResolveService(gasProps, transport, compoundFluidProps);
    chf = new ChfService(new ChfFilmService(compoundFluidProps));
    const poolRange = new PoolBoilingRangeService(
      chf,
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

  it('computes water plate CHF with K = 0.149', () => {
    const res = chf.evaluate({
      geometry: ChfGeometry.LargePlate,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_sat_K: 373.15,
      P_Pa: 101325,
    });
    expect(res.K).toBe(CHF.lienhardPlateK);
    expect(res.q_crit_sat_W_m2).toBeGreaterThan(1e6);
    expect(res.q_min_W_m2).toBeGreaterThan(0);
    expect(res.q_crit_W_m2).toBe(res.q_crit_sat_W_m2);
  });

  it('uses Berenson Auto on a film-boiling horizontal plate', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.FILM_BOILING_HORIZONTAL_PLATE,
      dimensions: { a: 0.1, b: 0.1 },
      T_surface_K: 573.15,
    });
    expect(res.correlation).toBe(CorrelationName.BerensonFilmPlate);
    expect(res.h_W_m2K).toBeGreaterThan(0);
  });

  it('keeps vertical film Auto on Isachenko or Hsu–Westwater', () => {
    const dto = {
      ...water,
      geometry: FlowGeometry.FILM_BOILING_VERTICAL_PLATE,
      dimensions: { b: 0.1 },
      T_surface_K: 573.15,
    };
    const res = service.nusselt(dto);
    const expected = FilmBoilingCorrelations.verticalAuto(films.resolve(dto), 0.1);
    expect(res.correlation).toBe(expected);
    expect(res.h_W_m2K).toBeGreaterThan(0);
  });

  it('uses Incropera 0.826 for sphere condensation Auto', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.CONDENSATION_SPHERE,
      dimensions: { a: 0.02 },
      T_surface_K: 363.15,
    });
    expect(res.correlation).toBe(CorrelationName.NusseltCondensation);
    expect(res.Nu).toBeGreaterThan(0);
    const rohsenow = service.nusselt({
      ...water,
      geometry: FlowGeometry.CONDENSATION_SPHERE,
      dimensions: { a: 0.02 },
      T_surface_K: 363.15,
      preferredCorrelation: CorrelationName.NusseltCondensationSphereRohsenow,
    });
    expect(rohsenow.correlation).toBe(CorrelationName.NusseltCondensationSphereRohsenow);
    expect(rohsenow.Nu).toBeLessThan(res.Nu);
  });

  it('selects Shah or Jaster–Kosky for in-tube condensation', () => {
    const annular = service.nusselt({
      ...water,
      geometry: FlowGeometry.CONDENSATION_IN_TUBE,
      dimensions: { a: 0.01 },
      T_surface_K: 363.15,
      condensation: { G_kg_m2s: 200, x: 0.5 },
    });
    expect(annular.correlation).toBe(CorrelationName.ShahCondensation);
    expect(annular.Nu).toBeGreaterThan(0);

    const stratified = service.nusselt({
      ...water,
      geometry: FlowGeometry.CONDENSATION_IN_TUBE,
      dimensions: { a: 0.01 },
      T_surface_K: 363.15,
      condensation: { G_kg_m2s: 8, x: 0.2 },
    });
    expect(stratified.correlation).toBe(CorrelationName.JasterKoskyCondensation);
  });

  it('refuses fluidized-bed Auto when particle inputs are missing', () => {
    expect(() => service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.2,
    })).toThrow(BadRequestException);
  });

  it('uses Molerus Auto for a fluidized bed', () => {
    const res = service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.2,
      fluidizedBed: {
        rho_p: 2500, Cp_p: 800, lambda_p: 1.5, alpha_mf: 0.45, U_mf_m_s: 0.05,
      },
    });
    expect(res.correlation).toBe(CorrelationName.MolerusFluidized);
    expect(res.Nu).toBeGreaterThan(0);
    expect(res.h_W_m2K).toBeGreaterThan(0);
    expect(res.fluidizedBed?.regime).toBe('fluidized');
    expect(res.fluidizedBed?.h_particle_W_m2K).toBeGreaterThan(0);
  });

  it('computes U_mf when it is omitted and refuses a fixed bed', () => {
    const computed = service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.0002 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 0.3,
      fluidizedBed: { rho_p: 2500, Cp_p: 800, lambda_p: 1.5, alpha_mf: 0.45 },
    });
    expect(computed.fluidizedBed?.U_mf_supplied).toBe(false);
    expect(computed.fluidizedBed?.U_mf_m_s).toBeGreaterThan(0);
    expect(() => service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.0002 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 1e-6,
      fluidizedBed: { rho_p: 2500, Cp_p: 800, lambda_p: 1.5, alpha_mf: 0.45 },
    })).toThrow(/fixed_bed/);
  });

  it('resolves quartz, SiC and lime particle properties from the catalogue', () => {
    const quartz = service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      fluid: 'air',
      T_fluid_K: 1200,
      w_m_s: 1.2,
      fluidizedBed: { particleCompoundId: 'quartz_(SiO2)', alpha_mf: 0.45 },
    });
    expect(quartz.correlation).toBe(CorrelationName.MolerusFluidized);
    expect(quartz.fluidizedBed?.regime).toBe('fluidized');
    expect(quartz.h_W_m2K).toBeGreaterThan(0);
    const sic = service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      fluid: 'air',
      T_fluid_K: 1200,
      w_m_s: 1.2,
      fluidizedBed: { particleCompoundId: 'silicon_carbide', alpha_mf: 0.45 },
    });
    expect(sic.correlation).toBe(CorrelationName.MolerusFluidized);
    expect(sic.h_W_m2K).toBeGreaterThan(0);
    const lime = service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      fluid: 'air',
      T_fluid_K: 1200,
      w_m_s: 1.2,
      fluidizedBed: { particleCompoundId: 'lime', alpha_mf: 0.45 },
    });
    expect(lime.correlation).toBe(CorrelationName.MolerusFluidized);
    expect(lime.fluidizedBed?.regime).toBe('fluidized');
    expect(lime.h_W_m2K).toBeGreaterThan(0);
    expect(() => service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      fluid: 'air',
      T_fluid_K: 2100,
      w_m_s: 1.2,
      fluidizedBed: { particleCompoundId: 'quartz_(SiO2)', alpha_mf: 0.45 },
    })).toThrow(/not solid/);
  });

  it('refuses molten salt and a liquid on the Molerus path', () => {
    expect(() => service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.001 },
      compoundId: 'sodium_nitrate',
      phase: FluidPhase.Liquid,
      T_fluid_K: 600,
      w_m_s: 0.2,
      fluidizedBed: { rho_p: 2500, Cp_p: 800, lambda_p: 1.5, alpha_mf: 0.45 },
    })).toThrow(/Molten salt/);
    const liquid = service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.003 },
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 293.15,
      w_m_s: 0.1,
      fluidizedBed: { rho_p: 2500, alpha_mf: 0.4 },
    });
    expect(liquid.correlation).toBe(CorrelationName.VdiM5LiquidFluidized);
    expect(() => service.nusselt({
      geometry: FlowGeometry.FLUIDIZED_BED,
      dimensions: { a: 0.003 },
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 293.15,
      w_m_s: 0.1,
      preferredCorrelation: CorrelationName.MolerusFluidized,
      fluidizedBed: { rho_p: 2500, alpha_mf: 0.4 },
    })).toThrow(/could not be formed/);
  });

  it('uses Gungor–Winterton Auto for in-tube flow boiling', () => {
    const res = service.nusselt({
      ...water,
      geometry: FlowGeometry.FLOW_BOILING_IN_TUBE,
      dimensions: { a: 0.01 },
      flowBoiling: { G_kg_m2s: 400, x: 0.3, q_W_m2: 5e4 },
    });
    expect(res.correlation).toBe(CorrelationName.GungorWinterton);
    expect(res.h_W_m2K).toBeGreaterThan(0);
    const kandlikar = service.nusselt({
      ...water,
      geometry: FlowGeometry.FLOW_BOILING_IN_TUBE,
      dimensions: { a: 0.01 },
      preferredCorrelation: CorrelationName.KandlikarFlowBoiling,
      flowBoiling: { G_kg_m2s: 400, x: 0.3, q_W_m2: 5e4 },
    });
    expect(kandlikar.correlation).toBe(CorrelationName.KandlikarFlowBoiling);
    expect(kandlikar.h_W_m2K).toBeGreaterThan(0);
  });

  it('refuses flow boiling without mass flux', () => {
    expect(() => service.nusselt({
      ...water,
      geometry: FlowGeometry.FLOW_BOILING_IN_TUBE,
      dimensions: { a: 0.01 },
    })).toThrow(BadRequestException);
  });
});
