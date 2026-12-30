import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { SurfaceMaterialKind } from '../../../../src/modules/thermodynamics/enums/surface-material-kind.enum';
import { DimensionlessNumbersService } from '../../../../src/modules/thermodynamics/services/dimensionless-numbers.service';
import { HtcCorrelationRankService } from '../../../../src/modules/thermodynamics/services/htc-correlation-rank.service';
import { SolutionHtcSweepAxis } from '../../../../src/modules/solutions/enums/solution-htc-sweep-axis.enum';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { SolutionExpansionService } from '../../../../src/modules/solutions/services/solution-expansion.service';
import { SolutionHtcService } from '../../../../src/modules/solutions/services/solution-htc.service';
import { SolutionHtcSweepService } from '../../../../src/modules/solutions/services/solution-htc-sweep.service';
import { SolutionElectrolyteBoilingService } from '../../../../src/modules/solutions/services/solution-electrolyte-boiling.service';
import { SolutionNucleateBoilingService } from '../../../../src/modules/solutions/services/solution-nucleate-boiling.service';
import { SolutionNucleateWindowService } from '../../../../src/modules/solutions/services/solution-nucleate-window.service';
import { SolutionPoolBoilingPropsService } from '../../../../src/modules/solutions/services/solution-pool-boiling-props.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { HtcRegimeHintService } from '../../../../src/modules/thermodynamics/services/htc-regime-hint.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { boilingCurve } from '../../thermodynamics/boiling-curve.factory';
import { leidenfrostGate } from '../../thermodynamics/leidenfrost-gate.factory';
import { KobaskoNucleateWindowService } from '../../../../src/modules/thermodynamics/services/kobasko-nucleate-window.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { AqueousDiagramStore } from '../../../../src/modules/solutions/utils/aqueous-diagram-store';
import { SOLUTION_HTC_SWEEP } from '../../../../src/modules/solutions/constants/solution-htc-sweep.constants';
import { BadRequestException } from '@nestjs/common';

function buildSweep(): { htc: SolutionHtcService; sweep: SolutionHtcSweepService } {
  SolutionDataStore.resetCache();
  AqueousDiagramStore.resetCache();
  const water = new WaterSaturationPressureService();
  const zemaitis = new ZemaitisSolutionActivityService();
  const single = new SolutionSinglePropertyService(
    water,
    new WaterLiquidTransportService(),
    zemaitis,
  );
  const sle = new SolutionBoilingSleService(
    new SolutionActivityBoilingService(water, zemaitis),
    new SolutionCondeSleService(water),
  );
  const properties = new SolutionPropertyService(water, zemaitis, single, sle);
  const fluid = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());
  const window = new KobaskoNucleateWindowService(
    {} as never,
    new PoolBoilingFilmService(fluid),
    new LeidenfrostPropsService(fluid, new MetalThermalService()),
  );
  const poolFilm = new PoolBoilingFilmService(fluid);
  const chf = new ChfService(new ChfFilmService(fluid));
  const poolProps = new SolutionPoolBoilingPropsService(single, sle);
  const nucleateWindow = new SolutionNucleateWindowService(
    sle,
    poolProps,
    poolFilm,
    chf,
    window,
    new LeidenfrostPropsService(fluid, new MetalThermalService()),
  );
  const htc = new SolutionHtcService(
    properties,
    sle,
    new SolutionExpansionService(single),
    new SolutionNucleateBoilingService(
      single,
      sle,
      new SolutionElectrolyteBoilingService(single, sle, fluid),
      window,
      poolProps,
      poolFilm,
    ),
    nucleateWindow,
    new DimensionlessNumbersService(),
    new HtcRegimeHintService(
      chf,
      new PoolBoilingRangeService(chf, poolFilm),
      leidenfrostGate(),
      window,
      boilingCurve(),
    ),
    new HtcCorrelationRankService(),
  );
  return { htc, sweep: new SolutionHtcSweepService(htc, sle, nucleateWindow) };
}

const BASE = {
  solute: 'NaCl',
  pressurePa: 101325,
  geometry: FlowGeometry.VERTICAL_PLATE,
  dimensions: { b: 0.1 },
  surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: SurfaceMaterialKind.Metal },
  T_initial_K: 1123.15,
  partRadius_m: 0.009,
};

describe('SolutionHtcSweepService', () => {
  it('returns two series when a comparison solution is requested', () => {
    const result = buildSweep().sweep.sweep({
      ...BASE,
      axis: SolutionHtcSweepAxis.Temperature,
      massFraction: 0.1,
      from: 283.15,
      to: 313.15,
      pointCount: 4,
      T_surface_K: 323.15,
      comparison: { solute: 'KCl', massFraction: 0.1, temperatureK: 293.15 },
    });
    expect(result.primary).toHaveLength(4);
    expect(result.comparison).toHaveLength(4);
    expect(result.primary.some((point) => point.flag === 'in_range')).toBe(true);
    expect(result.comparison!.some((point) => point.flag === 'in_range')).toBe(true);
    expect(result.primary[0].T_surface_K).toBe(323.15);
  });

  it('accepts surface, T_o and R on a concentration sweep', () => {
    const result = buildSweep().sweep.sweep({
      ...BASE,
      axis: SolutionHtcSweepAxis.MassFraction,
      temperatureK: 293.15,
      from: 0.02,
      to: 0.2,
      pointCount: 3,
      T_surface_K: 313.15,
    });
    expect(result.axis).toBe(SolutionHtcSweepAxis.MassFraction);
    expect(result.primary).toHaveLength(3);
    expect(result.primary.some((point) => point.flag === 'in_range')).toBe(true);
  });

  it('draws convection then nucleate on the wall-temperature axis and refuses past the ceiling', () => {
    const { htc, sweep } = buildSweep();
    const hint = htc.evaluate({
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 293.15,
      pressurePa: 101325,
      T_surface_K: 385,
      geometry: FlowGeometry.VERTICAL_PLATE,
      dimensions: { b: 0.1 },
      surface: BASE.surface,
      T_initial_K: BASE.T_initial_K,
      partRadius_m: BASE.partRadius_m,
    }).regimeHint;
    const boilingK = hint.boilingTemperature_K!;
    const ceilingK = hint.nucleateMaximumTemperature_K!;
    const result = sweep.sweep({
      ...BASE,
      axis: SolutionHtcSweepAxis.SurfaceTemperature,
      massFraction: 0.1,
      temperatureK: 293.15,
      from: 313.15,
      to: ceilingK + 20,
      pointCount: 5,
    });
    expect(result.axis).toBe(SolutionHtcSweepAxis.SurfaceTemperature);
    expect(result.primary[0].T_surface_K).toBe(313.15);
    expect(result.primary[0].flag).toBe('in_range');
    expect(result.primary[0].h_W_m2K).toBeGreaterThan(0);
    expect(result.primary[0].nucleate).toBeNull();
    const nucleate = result.primary.find((point) => point.T_surface_K > boilingK && point.flag === 'in_range');
    expect(nucleate?.nucleate?.alpha_W_m2K).toBeGreaterThan(0);
    expect(nucleate?.h_W_m2K).toBe(nucleate?.nucleate?.alpha_W_m2K);
    const past = result.primary[result.primary.length - 1];
    expect(past.T_surface_K).toBeGreaterThan(ceilingK);
    expect(past.flag).toBe('refused');
    expect(past.message).toBe(SOLUTION_HTC_SWEEP.filmOmitted);
    expect(past.h_W_m2K).toBeNull();
  });

  it('requires the held state of the chosen axis', () => {
    const { sweep } = buildSweep();
    expect(() => sweep.sweep({
      ...BASE,
      axis: SolutionHtcSweepAxis.Temperature,
      from: 283.15,
      to: 313.15,
      pointCount: 3,
      T_surface_K: 323.15,
    })).toThrow(BadRequestException);
    expect(() => sweep.sweep({
      ...BASE,
      axis: SolutionHtcSweepAxis.SurfaceTemperature,
      massFraction: 0.1,
      from: 313.15,
      to: 393.15,
      pointCount: 3,
    })).toThrow(BadRequestException);
  });
});
