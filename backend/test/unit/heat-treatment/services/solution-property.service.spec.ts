import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionPropertyReportService } from '../../../../src/modules/heat-treatment/services/solution-property-report.service';
import { SolutionPropertyService } from '../../../../src/modules/heat-treatment/services/solution-property.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import * as fs from 'fs';

const ATMOSPHERE_PA = 101325;
const ROOM_K = 293.15;

describe('SolutionPropertyService', () => {
  let service: SolutionPropertyService;

  beforeEach(() => {
    HeatTreatmentDataset.resetCache();
    service = new SolutionPropertyService(new WaterSaturationPressureService());
  });

  it('returns pure-water activity and refuses a concentration outside the density fit', () => {
    const inside = service.predict({
      solute: 'CaCl2',
      massFraction: 0,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(inside.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(inside.waterActivity.value).toBeCloseTo(1, 8);

    const outside = service.predict({
      solute: 'CaCl2',
      massFraction: 0.7,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(outside.density.flag).toBe(PropertyRangeFlag.Refused);
    expect(outside.density.value).toBeUndefined();
  });

  it('evaluates CaCl2 density and surface tension and refuses viscosity', () => {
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
    expect(result.viscosity.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.thermalConductivity.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.heatCapacity.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.waterActivity.value).toBeGreaterThan(0);
    expect(result.waterActivity.value).toBeLessThan(1);
  });

  it('refuses salts with no registered activity model', () => {
    const result = service.predict({
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.boilingTemperature.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.saturationConcentration.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.density.flag).toBe(PropertyRangeFlag.Refused);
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

  it('refuses a temperature outside the water vapour-pressure range', () => {
    const result = service.predict({
      solute: 'CaCl2',
      massFraction: 0.1,
      temperatureK: 200,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.waterActivity.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.density.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.saturationConcentration.flag).toBe(PropertyRangeFlag.Refused);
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
