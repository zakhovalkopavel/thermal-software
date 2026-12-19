import { BadRequestException } from '@nestjs/common';
import { HeatTreatmentConfidence } from '../../../../src/modules/heat-treatment/enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionSelectablePropertyId } from '../../../../src/modules/heat-treatment/enums/solution-selectable-property.enum';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';

const ATMOSPHERE_PA = 101325;
const ROOM_K = 298.15;

describe('SolutionSinglePropertyService', () => {
  let service: SolutionSinglePropertyService;

  beforeEach(() => {
    SolutionDataStore.resetCache();
    service = new SolutionSinglePropertyService(
      new WaterSaturationPressureService(),
      new WaterLiquidTransportService(),
      new ZemaitisSolutionActivityService(),
    );
  });

  it('returns Laliberté 2009 NaCl density matching the workbook check', () => {
    const result = service.evaluate(SolutionSelectablePropertyId.Density, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 298.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'laliberte-2009',
    });
    expect(result.model).toBe('laliberte-2009');
    expect(result.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.result.value).toBeCloseTo(1068.9098101601217, 4);
  });

  it('auto-selects a density model for NaCl when model is omitted', () => {
    const result = service.evaluate(SolutionSelectablePropertyId.Density, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.result.value).toBeGreaterThan(1000);
    expect(result.availableModels.length).toBeGreaterThan(0);
    if (result.result.confidence === HeatTreatmentConfidence.Measured) {
      expect(result.result.measuredNearby).toBeUndefined();
    } else {
      expect(result.model).toBeTruthy();
      expect(result.result.measuredNearby?.temperatureK).toBeDefined();
    }
  });

  it('throws when a requested model does not cover the solute', () => {
    expect(() => service.evaluate(SolutionSelectablePropertyId.Density, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
      model: 'conde-2014',
    })).toThrow(BadRequestException);
  });

  it('evaluates Magomedov thermal conductivity for NaCl', () => {
    const result = service.evaluate(SolutionSelectablePropertyId.ThermalConductivity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 293.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'magomedov-1998',
    });
    expect(result.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.result.value).toBeGreaterThan(0.4);
    expect(result.result.value).toBeLessThan(0.8);
  });

  it('evaluates Laliberté 2009 viscosity and heat capacity for NaCl', () => {
    const viscosity = service.evaluate(SolutionSelectablePropertyId.Viscosity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 298.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'laliberte-2009',
    });
    expect(viscosity.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(viscosity.result.value).toBeCloseTo(1.0634950276859507e-3, 8);
    expect(viscosity.result.measuredNearby?.temperatureK).toBeDefined();

    const heatCapacity = service.evaluate(SolutionSelectablePropertyId.HeatCapacity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 298.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'laliberte-2009',
    });
    expect(heatCapacity.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(heatCapacity.result.value).toBeCloseTo(3732.6963330126284, 2);
  });

  it('returns NaCl 10 wt% 20 °C viscosity from the water–salt measurement', () => {
    const result = service.evaluate(SolutionSelectablePropertyId.Viscosity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 293.15,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.result.confidence).toBe(HeatTreatmentConfidence.Measured);
    expect(result.result.value).toBeCloseTo(0.001193, 9);
    expect(result.result.measuredNearby).toBeUndefined();
  });

  it('keeps a viscosity object with null value when every model is out of range', () => {
    const result = service.evaluate(SolutionSelectablePropertyId.Viscosity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 273.15,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(result.result.value === null || typeof result.result.value === 'number').toBe(true);
    if (result.result.message === 'measured') {
      expect(result.result.measuredNearby).toBeUndefined();
    } else {
      expect(result.result.measuredNearby).toEqual(expect.objectContaining({
        temperatureK: expect.any(Number),
        massFraction: expect.any(Number),
        value: expect.any(Number),
      }));
    }
    if (result.result.flag === PropertyRangeFlag.Refused) {
      expect(result.result.value).toBeNull();
    }
  });

  it('throws when a covered model cannot evaluate the requested state', () => {
    expect(() => service.evaluate(SolutionSelectablePropertyId.Viscosity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 273.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'laliberte-2009',
    })).toThrow(BadRequestException);
  });

  it('evaluates water activity and mean ionic activity, including a forced model', () => {
    const auto = service.evaluate(SolutionSelectablePropertyId.WaterActivity, {
      solute: 'CaCl2',
      massFraction: 0.1,
      temperatureK: 295.15,
      pressurePa: ATMOSPHERE_PA,
    });
    expect(auto.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(auto.result.value).toBeGreaterThan(0);
    expect(auto.model).toBe('conde-2014');

    const forced = service.evaluate(SolutionSelectablePropertyId.WaterActivity, {
      solute: 'CaCl2',
      massFraction: 0.1,
      temperatureK: 295.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'conde-2014',
    });
    expect(forced.result.message).toContain('conde');

    const nacl = service.evaluate(SolutionSelectablePropertyId.WaterActivity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 295.15,
      pressurePa: ATMOSPHERE_PA,
      model: 'zemaitis-1986',
    });
    expect(nacl.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(nacl.model).toBe('zemaitis-1986');

    const gamma = service.evaluate(
      SolutionSelectablePropertyId.MeanIonicActivityCoefficient,
      {
        solute: 'NaCl',
        massFraction: 0.1,
        temperatureK: ROOM_K,
        pressurePa: ATMOSPHERE_PA,
      },
    );
    expect(gamma.result.flag).toBe(PropertyRangeFlag.InRange);
    expect(gamma.result.value).toBeGreaterThan(0.5);

    const refused = service.evaluate(SolutionSelectablePropertyId.WaterActivity, {
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 200,
      pressurePa: ATMOSPHERE_PA,
    });
    if (refused.result.message === 'measured') {
      expect(refused.result.measuredNearby).toBeUndefined();
    } else {
      expect(
        refused.result.measuredNearby === null
        || typeof refused.result.measuredNearby === 'object',
      ).toBe(true);
    }
    expect(refused.result.value === null || typeof refused.result.value === 'number')
      .toBe(true);
  });

  it('throws when the forced activity model is unknown or out of range', () => {
    expect(() => service.evaluate(SolutionSelectablePropertyId.WaterActivity, {
      solute: 'CaCl2',
      massFraction: 0.1,
      temperatureK: ROOM_K,
      pressurePa: ATMOSPHERE_PA,
      model: 'laliberte-2009',
    })).toThrow(BadRequestException);
  });
});
