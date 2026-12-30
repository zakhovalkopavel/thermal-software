import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { DimensionlessNumbersService } from '../../../../src/modules/thermodynamics/services/dimensionless-numbers.service';
import { HtcCorrelationRankService } from '../../../../src/modules/thermodynamics/services/htc-correlation-rank.service';
import { SolutionPartShape } from '../../../../src/modules/solutions/enums/solution-part-shape.enum';
import { SolutionSweepAxis } from '../../../../src/modules/solutions/enums/solution-sweep-axis.enum';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { SolutionExpansionService } from '../../../../src/modules/solutions/services/solution-expansion.service';
import { SolutionHtcService } from '../../../../src/modules/solutions/services/solution-htc.service';
import { SolutionHtcRegime } from '../../../../src/modules/solutions/enums/solution-htc-regime.enum';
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

function buildHtc(): SolutionHtcService {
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
  return new SolutionHtcService(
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
    new SolutionNucleateWindowService(
      sle,
      poolProps,
      poolFilm,
      chf,
      window,
      new LeidenfrostPropsService(fluid, new MetalThermalService()),
    ),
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
}

const BASE = {
  solute: 'NaCl',
  massFraction: 0.1,
  temperatureK: 293.15,
  pressurePa: 101325,
  T_surface_K: 313.15,
  geometry: FlowGeometry.VERTICAL_PLATE,
  dimensions: { b: 0.1 },
};

describe('SolutionHtcService', () => {
  it('returns finite natural-convection h for NaCl in the homogeneous window', () => {
    const result = buildHtc().evaluate(BASE);
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.h_W_m2K).toBeGreaterThan(0);
    expect(Number.isFinite(result.primary.h_W_m2K!)).toBe(true);
    expect(result.primary.beta_1_K).not.toBeNull();
    expect(result.comparison).toBeNull();
    expect(result.regimeHint.missingBoundaries.join(' ')).toMatch(/threshold is unknown/i);
    expect(result.regimeHint.notes.join(' ')).toMatch(/does not offer film boiling/i);
  });

  it('notes the CHF wire data for a boiling salt solution, and not below boiling', () => {
    const boiling = buildHtc().evaluate({ ...BASE, T_surface_K: 390 }).regimeHint;
    expect(boiling.q_crit_W_m2).toBeGreaterThan(0);
    expect(boiling.notes.join(' ')).toContain('measured on horizontal wires');
    expect(boiling.notes.join(' ')).not.toContain('above the 72 K');
    const cold = buildHtc().evaluate(BASE).regimeHint;
    expect(cold.notes.join(' ')).not.toContain('measured on horizontal wires');
  });

  it('refuses HTC above salt saturation', () => {
    const result = buildHtc().evaluate({ ...BASE, massFraction: 0.35 });
    expect(result.primary.flag).toBe('refused');
    expect(result.primary.h_W_m2K).toBeNull();
  });

  it('returns two series when a comparison solution is requested', () => {
    const result = buildHtc().sweep({
      solute: 'NaCl',
      pressurePa: 101325,
      axis: SolutionSweepAxis.Temperature,
      massFraction: 0.1,
      from: 283.15,
      to: 313.15,
      pointCount: 4,
      T_surface_K: 323.15,
      geometry: FlowGeometry.VERTICAL_PLATE,
      dimensions: { b: 0.1 },
      comparison: { solute: 'KCl', massFraction: 0.1, temperatureK: 293.15 },
    });
    expect(result.primary).toHaveLength(4);
    expect(result.comparison).toHaveLength(4);
    expect(result.primary.some((point) => point.flag === 'in_range')).toBe(true);
    expect(result.comparison!.some((point) => point.flag === 'in_range')).toBe(true);
  });

  it('returns Jamialahmadi nucleate α for dilute NaCl above saturation', () => {
    const result = buildHtc().evaluate({
      ...BASE,
      massFraction: 0.02,
      temperatureK: 293.15,
      T_surface_K: 390,
    });
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.nucleate?.correlation).toBe('jamialahmadi_2004');
    expect(result.primary.nucleate?.alpha_W_m2K).toBeGreaterThan(0);
  });

  it('places printed 25% NaCl nucleate above Kobasko T_II', () => {
    const service = buildHtc();
    const probe = service.evaluate({
      ...BASE,
      massFraction: 0.25,
      T_surface_K: 400,
    });
    expect(probe.regimeHint.nucleateMinimumTemperature_K).toBeGreaterThan(
      probe.regimeHint.boilingTemperature_K!,
    );
    const T_II = probe.regimeHint.nucleateMinimumTemperature_K!;
    const below = service.evaluate({
      ...BASE,
      massFraction: 0.25,
      T_surface_K: 0.5 * (probe.regimeHint.boilingTemperature_K! + T_II),
    });
    expect(below.regimeHint.regime).toBe('convection');
    const above = service.evaluate({
      ...BASE,
      massFraction: 0.25,
      T_surface_K: T_II + 2,
    });
    expect(above.regimeHint.regime).toBe('nucleate');
  });

  it('leaves T_II unnamed when no printed Tolubinsky bubble row matches', () => {
    const result = buildHtc().evaluate(BASE);
    expect(result.regimeHint.nucleateMinimumTemperature_K).toBeUndefined();
  });

  it('returns Rohsenow nucleate α for 10% NaCl above saturation and names the CHF ceiling', () => {
    const result = buildHtc().evaluate({
      ...BASE,
      T_surface_K: 385,
      regime: SolutionHtcRegime.Nucleate,
    });
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.nucleate?.correlation).toBe('rohsenow');
    expect(result.primary.nucleate?.alpha_W_m2K).toBeGreaterThan(0);
    expect(result.primary.h_W_m2K).toBe(result.primary.nucleate?.alpha_W_m2K);
    expect(result.regimeHint.nucleateMaximumTemperature_K).toBeGreaterThan(
      result.regimeHint.boilingTemperature_K!,
    );
    expect(result.regimeHint.q_crit_W_m2).toBeGreaterThan(0);
    expect(result.regimeHint.criticalTemperature_K).toBeGreaterThan(
      result.regimeHint.boilingTemperature_K!,
    );
  });

  it('lists Kobasko T_I as the 10% NaCl self-regulated ceiling', () => {
    const result = buildHtc().evaluate({ ...BASE, T_surface_K: 385 });
    expect(result.primary.nucleate?.correlation).toBe('rohsenow');
    expect(result.primary.nucleate?.alpha_W_m2K).toBeGreaterThan(0);
    expect(result.regimeHint.nucleateMaximumTemperature_K).toBeGreaterThan(
      result.regimeHint.boilingTemperature_K!,
    );
    expect(result.regimeHint.nucleateMaximumTemperature_K).not.toBe(
      result.regimeHint.criticalTemperature_K,
    );
    expect(result.regimeHint.criticalTemperature_K).toBeGreaterThan(
      result.regimeHint.boilingTemperature_K!,
    );
  });

  it('recovers Tolubinsky nucleate α for the printed 25% NaCl row', () => {
    const result = buildHtc().evaluate({
      ...BASE,
      massFraction: 0.25,
      T_surface_K: 400,
    });
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.nucleate?.alpha_W_m2K).toBeGreaterThan(1e3);
    expect(result.primary.nucleate?.Nu).toBeGreaterThan(0);
    expect(result.primary.nucleate?.correlation).toBe('tolubinsky_kobasko');
  });

  it('reports Kobasko duration when part size, shape, and diffusivity are given', () => {
    const result = buildHtc().evaluate({
      ...BASE,
      massFraction: 0.25,
      T_surface_K: 400,
      part: {
        shape: SolutionPartShape.Cylinder,
        thicknessM: 0.018,
        diffusivityM2s: 4e-6,
        conductivityWmK: 45,
      },
    });
    expect(result.primary.nucleate?.duration_s).toBeGreaterThan(0);
  });

  it('reports convection h only when the convection regime is selected', () => {
    const result = buildHtc().evaluate({ ...BASE, T_surface_K: 390, regime: SolutionHtcRegime.Convection });
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.nucleate).toBeNull();
    expect(result.primary.h_W_m2K).toBeGreaterThan(0);
  });

  it('reports nucleate α as h when the nucleate regime is selected', () => {
    const result = buildHtc().evaluate({
      ...BASE,
      massFraction: 0.02,
      T_surface_K: 390,
      regime: SolutionHtcRegime.Nucleate,
    });
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.nucleate?.alpha_W_m2K).toBeGreaterThan(0);
    expect(result.primary.h_W_m2K).toBe(result.primary.nucleate?.alpha_W_m2K);
  });

  it('returns ranked correlations and a compare pack when compareAll is set', () => {
    const result = buildHtc().evaluate({ ...BASE, compareAll: true });
    expect(result.correlations.length).toBeGreaterThan(0);
    expect(result.allCorrelations).toBeDefined();
    expect(Object.keys(result.allCorrelations ?? {}).length).toBeGreaterThan(0);
  });
});
