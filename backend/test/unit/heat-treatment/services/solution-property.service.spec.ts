import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionPropertyReportService } from '../../../../src/modules/heat-treatment/services/solution-property-report.service';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { AqueousDiagramStore } from '../../../../src/modules/solutions/utils/aqueous-diagram-store';
import * as fs from 'fs';

const ATMOSPHERE_PA = 101325;
const ROOM_K = 293.15;

function buildSolutionPropertyService(): SolutionPropertyService {
  HeatTreatmentDataset.resetCache();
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
  return new SolutionPropertyService(water, zemaitis, single, sle);
}

describe('SolutionPropertyService', () => {
  let service: SolutionPropertyService;

  beforeEach(() => {
    service = buildSolutionPropertyService();
  });

  it('returns pure-water activity and refuses density outside every model window', () => {
    const inside = service.predict({
      solute: 'CaCl2',
      massFraction: 0,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(inside.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(inside.waterActivity.value).toBeCloseTo(1, 8);
    expect(inside.liquidTmin_K).toEqual(expect.any(Number));
    expect(inside.liquidTmax_K).toEqual(expect.any(Number));
    expect(inside.liquidTmin_K!).toBeLessThan(ROOM_K);
    expect(inside.liquidTmax_K!).toBeGreaterThan(ROOM_K);

    const outside = service.predict({
      solute: 'CaCl2',
      massFraction: 0.7,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(outside.density.flag).toBe(PropertyRangeFlag.Refused);
    expect(outside.density.value).toBeNull();
  });

  it('evaluates CaCl2 density and surface tension and fills other transport when models exist', () => {
    const result = service.predict({
      solute: 'CaCl2',
      massFraction: 0.2,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.density.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.density.value).toBeGreaterThan(1000);
    expect(result.surfaceTension.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.surfaceTension.unit).toBe('N/m');
    expect(result.viscosity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.thermalConductivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.heatCapacity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.waterActivity.value).toBeGreaterThan(0);
    expect(result.waterActivity.value).toBeLessThan(1);
  });

  it('uses Zemaitis a_w and γ± for NaCl when Conde is absent', () => {
    const result = service.predict({
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 295.15,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.waterActivity.value).toBeGreaterThan(0.9);
    expect(result.waterActivity.value).toBeLessThan(1);
    expect(result.waterActivity.message).toContain('pitzer');
    expect(result.meanIonicActivityCoefficient.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.meanIonicActivityCoefficient.value).toBeGreaterThan(0.5);
    expect(result.boilingTemperature.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.boilingTemperature.value).toBeGreaterThan(373);
    expect(result.saturationConcentration.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.saturationConcentration.value).toBeGreaterThan(0.2);
    expect(result.density.flag).toBe(PropertyRangeFlag.InRange);
  });

  it('returns measured NaCl water activity and viscosity at a tabulated 20 °C point', () => {
    const result = service.predict({
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.waterActivity.message).toBe('measured');
    expect(result.waterActivity.measuredNearby).toBeUndefined();
    expect(result.viscosity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.viscosity.value).toBeCloseTo(0.001193, 9);
    expect(result.viscosity.measuredNearby).toBeUndefined();
  });

  it('returns MgCl2 γ± at 10 wt% and 25 °C while freeze-out stays refused', () => {
    const result = service.predict({
      solute: 'MgCl2',
      massFraction: 0.1,
      temperatureK: 298.15,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.meanIonicActivityCoefficient.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.meanIonicActivityCoefficient.value).toBeGreaterThan(0.5);
    expect(result.freezeOutConcentration.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.density.flag).toBe(PropertyRangeFlag.InRange);
  });

  it('keeps Conde a_w for CaCl2 and still returns Zemaitis γ±', () => {
    const result = service.predict({
      solute: 'CaCl2',
      massFraction: 0.1,
      temperatureK: 295.15,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.waterActivity.message).toContain('conde');
    expect(result.meanIonicActivityCoefficient.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.saturationConcentration.ref).toBe('Conde2014');
  });

  it('boils pure water near 373 K and returns a crystallization concentration', () => {
    const result = service.predict({
      solute: 'CaCl2',
      massFraction: 0,
      temperatureK: 350,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.boilingTemperature.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.boilingTemperature.value).toBeGreaterThan(370);
    expect(result.boilingTemperature.value).toBeLessThan(380);
    expect(result.saturationConcentration.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.saturationConcentration.value).toBeGreaterThan(0.5);
    expect(result.saturationConcentration.value).toBeLessThan(0.7);
    expect(result.boilingSaturation.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.boilingSaturation.value).toBeGreaterThan(0);
    expect(result.boilingSaturation.value).toBeLessThan(1);
  });

  it('refuses activity and saturation when temperature is outside the water window', () => {
    const result = service.predict({
      solute: 'CaCl2',
      massFraction: 0.1,
      temperatureK: 200,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.waterActivity.value).toBeNull();
    expect(result.saturationConcentration.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.saturationConcentration.value).toBeNull();
    expect(result.viscosity.value).toBeNull();
  });
});

describe('SolutionPropertyReportService', () => {
  it('writes a property by salt coverage table', () => {
    HeatTreatmentDataset.resetCache();
    const path = new SolutionPropertyReportService().writeReport();
    const body = fs.readFileSync(path, 'utf8');
    expect(body).toContain('| CaCl2 | waterActivity |');
    expect(body).toContain('refused: no registered correlation');
    expect(body).toContain('not stated');
    expect(body).toContain('| NaCl | density |');
  });
});
