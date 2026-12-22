import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { DimensionlessNumbersService } from '../../../../src/modules/thermodynamics/services/dimensionless-numbers.service';
import { SolutionPartShape } from '../../../../src/modules/solutions/enums/solution-part-shape.enum';
import { SolutionSweepAxis } from '../../../../src/modules/solutions/enums/solution-sweep-axis.enum';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { SolutionExpansionService } from '../../../../src/modules/solutions/services/solution-expansion.service';
import { SolutionHtcService } from '../../../../src/modules/solutions/services/solution-htc.service';
import { SolutionNucleateBoilingService } from '../../../../src/modules/solutions/services/solution-nucleate-boiling.service';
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
  return new SolutionHtcService(
    properties,
    sle,
    new SolutionExpansionService(single),
    new SolutionNucleateBoilingService(single, sle),
    new DimensionlessNumbersService(),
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

  it('recovers Tolubinsky nucleate α for the printed 25% NaCl row', () => {
    const result = buildHtc().evaluate({
      ...BASE,
      massFraction: 0.25,
      T_surface_K: 400,
    });
    expect(result.primary.flag).toBe('in_range');
    expect(result.primary.nucleate?.alpha_W_m2K).toBeGreaterThan(0);
    expect(result.primary.nucleate?.Nu).toBeGreaterThan(0);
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
});
