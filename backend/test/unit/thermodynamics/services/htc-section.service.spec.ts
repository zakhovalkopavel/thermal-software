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
import { HtcRegimeHintService } from '../../../../src/modules/thermodynamics/services/htc-regime-hint.service';
import { KobaskoNucleateWindowService } from '../../../../src/modules/thermodynamics/services/kobasko-nucleate-window.service';
import { HtcCorrelationRankService } from '../../../../src/modules/thermodynamics/services/htc-correlation-rank.service';
import { HtcGasRadiationService } from '../../../../src/modules/thermodynamics/services/htc-gas-radiation.service';
import { HtcSectionService } from '../../../../src/modules/thermodynamics/services/htc-section.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { boilingCurve } from '../boiling-curve.factory';
import { leidenfrostGate } from '../leidenfrost-gate.factory';
import { RadiationService } from '../../../../src/modules/thermodynamics/services/radiation.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { RefractoryThermalService } from '../../../../src/modules/refractory/services/catalog/refractory-thermal.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { TransferSide } from '../../../../src/modules/thermodynamics/enums/transfer-side.enum';
import { SurfaceMaterialKind } from '../../../../src/modules/thermodynamics/enums/surface-material-kind.enum';
import { HtcHintRegime } from '../../../../src/modules/thermodynamics/enums/htc-hint-regime.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { LeidenfrostWallClass } from '../../../../src/modules/thermodynamics/enums/leidenfrost-wall-class.enum';

function section(): HtcSectionService {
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
  const poolFilm = new PoolBoilingFilmService(compoundFluidProps);
  const poolRange = new PoolBoilingRangeService(
    new ChfService(new ChfFilmService(compoundFluidProps)),
    poolFilm,
  );
  const compare = new NusseltCompareService(numbers, props, fluidResolve, poolRange);
  const calc = new DimensionlessCalculationService(numbers, props, fluidResolve, compare, poolRange);
  return new HtcSectionService(
    calc,
    compare,
    new HtcRegimeHintService(
      new ChfService(new ChfFilmService(compoundFluidProps)),
      poolRange,
      leidenfrostGate(compoundFluidProps),
      new KobaskoNucleateWindowService(
        calc,
        poolFilm,
        new LeidenfrostPropsService(compoundFluidProps, new MetalThermalService()),
      ),
      boilingCurve(),
    ),
    new HtcCorrelationRankService(),
    new HtcGasRadiationService(new RadiationService(), new MetalThermalService(), new RefractoryThermalService()),
    poolRange,
  );
}

describe('HtcSectionService', () => {
  it('returns hint, rank and a gas radiation split for flue gas in a pipe', () => {
    const result = section().evaluate({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'gas_mix',
      composition: { N2: 0.72, CO2: 0.12, H2O: 0.1, O2: 0.06 },
      T_fluid_K: 1200,
      T_surface_K: 800,
      w_m_s: 5,
      transferSide: TransferSide.Internal,
      surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: SurfaceMaterialKind.Metal },
    });
    expect(result.transferSide).toBe(TransferSide.Internal);
    expect(result.regimeHint?.regime).toBe(HtcHintRegime.Convection);
    expect(result.correlations?.[0]?.rank).toBe(1);
    expect(result.h_conv_W_m2K).toBeGreaterThan(0);
    expect(result.h_rad_W_m2K).toBeGreaterThan(0);
    expect(result.h_W_m2K).toBeCloseTo((result.h_conv_W_m2K ?? 0) + (result.h_rad_W_m2K ?? 0), 8);
  });

  it('names nucleate on steel at a 181 °C wall and still marks the Rohsenow flux past CHF', () => {
    const result = section().evaluate({
      geometry: FlowGeometry.POOL_BOILING,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 293.15,
      T_surface_K: 454.15,
      P_Pa: 101325,
      w_m_s: 0,
      compareAll: true,
      transferSide: TransferSide.External,
      surface: { wallClass: LeidenfrostWallClass.Stainless, wallCompoundId: 'aisi_304', surfaceFactorGamma: 1 },
      kobasko: { objectGeometry: FlowGeometry.VERTICAL_PLATE, objectDimensions: { b: 0.4 } },
    });
    expect(result.regime).toBe('nucleate');
    expect(result.isNatural).toBe(false);
    expect(result.rangeValid).toBe(false);
    expect(result.regimeHint?.nucleateMaximumTemperature_K).toBeLessThan(454.15);
    expect(result.regimeHint?.regime).toBeNull();
    expect(result.regimeHint?.boilingCurve?.q_W_m2).toBeLessThan(result.regimeHint!.q_crit_W_m2!);
    expect(result.warning).toMatch(/critical heat flux/i);
  });

  it('returns 400 when transferSide disagrees with the geometry', () => {
    expect(() => section().evaluate({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'air',
      T_fluid_K: 300,
      w_m_s: 10,
      transferSide: TransferSide.External,
    })).toThrow(BadRequestException);
  });

  it('fills comparison rows for the selected compareKeys subset', () => {
    const result = section().evaluate({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'air',
      T_fluid_K: 300,
      T_surface_K: 320,
      w_m_s: 10,
      compareKeys: [CorrelationName.Gnielinski, CorrelationName.DittusBoelter],
    });
    expect(Object.keys(result.allCorrelations ?? {}).sort()).toEqual(['dittus_boelter', 'gnielinski']);
  });
});
