import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionSweepAxis } from '../../../../src/modules/solutions/enums/solution-sweep-axis.enum';
import { SolutionPropertySweepService } from '../../../../src/modules/solutions/services/solution-property-sweep.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';

describe('SolutionPropertySweepService', () => {
  it('refuses points past salt saturation on a concentration sweep', () => {
    const water = new WaterSaturationPressureService();
    const zemaitis = new ZemaitisSolutionActivityService();
    const sle = new SolutionBoilingSleService(
      new SolutionActivityBoilingService(water, zemaitis),
      new SolutionCondeSleService(water),
    );
    const single = new SolutionSinglePropertyService(
      water,
      new WaterLiquidTransportService(),
      zemaitis,
    );
    const properties = new SolutionPropertyService(water, zemaitis, single, sle);
    const sweep = new SolutionPropertySweepService(properties, sle);
    const result = sweep.sweep({
      solute: 'NaCl',
      pressurePa: 101325,
      axis: SolutionSweepAxis.MassFraction,
      temperatureK: 293.15,
      from: 0.05,
      to: 0.35,
      pointCount: 7,
    });
    expect(result.points).toHaveLength(7);
    expect(result.saturationConcentration.flag).toBe(PropertyRangeFlag.InRange);
    const past = result.points.filter(
      (point) => point.massFraction > (result.saturationConcentration.value ?? 1),
    );
    expect(past.length).toBeGreaterThan(0);
    for (const point of past) {
      expect(point.density.flag).toBe(PropertyRangeFlag.Refused);
      expect(point.density.value).toBeNull();
    }
  });

  it('keeps calculated grid values separate from stored surface-tension measurements', () => {
    const water = new WaterSaturationPressureService();
    const zemaitis = new ZemaitisSolutionActivityService();
    const sle = new SolutionBoilingSleService(
      new SolutionActivityBoilingService(water, zemaitis),
      new SolutionCondeSleService(water),
    );
    const single = new SolutionSinglePropertyService(
      water,
      new WaterLiquidTransportService(),
      zemaitis,
    );
    const properties = new SolutionPropertyService(water, zemaitis, single, sle);
    const sweep = new SolutionPropertySweepService(properties, sle);
    const result = sweep.sweep({
      solute: 'NaCl',
      pressurePa: 101325,
      axis: SolutionSweepAxis.MassFraction,
      temperatureK: 293.15,
      from: 0,
      to: 0.21,
      pointCount: 16,
    });
    const measuredGrid = result.points.find((point) => Math.abs(point.massFraction - 0.14) <= 1e-9);
    expect(measuredGrid?.surfaceTension.message).not.toBe('measured');
    expect(measuredGrid?.surfaceTension.confidence).not.toBe('measured');
    expect(result.measured.surfaceTension.some((point) => (
      Math.abs(point.massFraction - 0.14) <= 1e-3
    ))).toBe(true);
  });
});
