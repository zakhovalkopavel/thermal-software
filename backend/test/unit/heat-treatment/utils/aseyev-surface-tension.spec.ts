import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { AseyevMethodsDataset } from '../../../../src/modules/heat-treatment/utils/aseyev-methods-dataset';
import { AseyevSurfaceTension } from '../../../../src/modules/heat-treatment/utils/aseyev-surface-tension';
import { AseyevVaporPressure } from '../../../../src/modules/heat-treatment/utils/aseyev-vapor-pressure';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import {
  ASEYEV_SURFACE_TENSION_EQUATIONS,
  ASEYEV_VAPOR_PRESSURE_EQUATIONS,
  ASEYEV_VAPOR_PRESSURE_GROUPS,
} from '../data/aseyev-checkpoint-register.data';

describe('Aseyev surface tension and vapor pressure', () => {
  const water = { B: 0.2, b: -0.5, mu: 1, criticalTemperatureK: 600 };

  it('evaluates equations (5.5) and (5.4) and refuses a bad state', () => {
    expect([...AseyevSurfaceTension.EQUATIONS]).toEqual([...ASEYEV_SURFACE_TENSION_EQUATIONS]);
    const sigmaWater = AseyevSurfaceTension.water(300, water);
    expect(sigmaWater).toBeCloseTo(0.2 * 0.5 * (1 - 0.5 * 0.5), 12);
    expect(AseyevSurfaceTension.solution(sigmaWater ?? 0, 0.8, 0.05)).toBeCloseTo(
      (sigmaWater ?? 0) + 0.05 * 0.2,
      12,
    );
    expect(AseyevSurfaceTension.water(600, water)).toBeUndefined();
    expect(AseyevSurfaceTension.solution(0.07, 1.1, 0.05)).toBeUndefined();
  });

  it('evaluates the vapor-pressure depression and the base-10 solution pressure', () => {
    expect([...AseyevVaporPressure.EQUATIONS]).toEqual([...ASEYEV_VAPOR_PRESSURE_EQUATIONS]);
    const depression = AseyevVaporPressure.depression(50, 1, [-0.02, 0.0001, -0.008, 0, 0, 0]);
    expect(depression).toBeCloseTo(-0.02 + 0.0001 * 50 - 0.008, 12);
    const pressure = AseyevVaporPressure.pressure(1000, [
      { molality: 1, depression: -0.01 },
      { molality: 2, depression: -0.02 },
    ]);
    expect(pressure).toBeCloseTo(1000 * 10 ** (-0.01 - 0.04), 8);
    expect(AseyevVaporPressure.waterActivity(pressure ?? 0, 1000)).toBeCloseTo((pressure ?? 0) / 1000, 8);
    expect(AseyevVaporPressure.depression(50, -1, [0, 0, 0, 0, 0, 0])).toBeUndefined();
    expect(AseyevVaporPressure.waterActivity(2000, 1000)).toBeUndefined();
  });

  it('registers every stored group and leaves surface tension on Conde', () => {
    const surface = AseyevMethodsDataset.readSurfaceTension();
    if (surface) {
      expect(surface.equations.map((equation) => equation.id).sort())
        .toEqual([...ASEYEV_SURFACE_TENSION_EQUATIONS].sort());
    } else {
      expect(surface).toBeUndefined();
    }
    const vapor = AseyevMethodsDataset.readVaporPressure();
    expect(vapor).toBeDefined();
    const groups = [
      ...new Set(
        (vapor?.tables ?? [])
          .flatMap((table) => table.groups ?? [])
          .map((group) => String(group.formula)),
      ),
    ].sort();
    expect(groups).toEqual([...ASEYEV_VAPOR_PRESSURE_GROUPS].sort());

    HeatTreatmentDataset.resetCache();
    SolutionDataStore.resetCache();
    const waterSat = new WaterSaturationPressureService();
    const zemaitis = new ZemaitisSolutionActivityService();
    const service = new SolutionPropertyService(
      waterSat,
      zemaitis,
      new SolutionSinglePropertyService(
        waterSat,
        new WaterLiquidTransportService(),
        zemaitis,
      ),
      new SolutionBoilingSleService(
        new SolutionActivityBoilingService(waterSat, zemaitis),
        new SolutionCondeSleService(waterSat),
      ),
    );
    const calcium = service.predict({
      solute: 'CaCl2',
      massFraction: 0.2,
      temperatureK: 293.15,
      pressurePa: 101325,
    });
    const sodium = service.predict({
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 293.15,
      pressurePa: 101325,
    });
    expect(calcium.surfaceTension.flag).toBe(PropertyRangeFlag.InRange);
    expect(sodium.surfaceTension.flag).toBe(PropertyRangeFlag.InRange);
    expect(sodium.surfaceTension.value).toBeGreaterThan(0);
    if (sodium.surfaceTension.message === 'measured') {
      expect(sodium.surfaceTension.measuredNearby).toBeUndefined();
    } else {
      expect(sodium.surfaceTension.measuredNearby?.temperatureK).toBeDefined();
    }
  });
});
