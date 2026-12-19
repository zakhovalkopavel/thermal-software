import { BadRequestException } from '@nestjs/common';
import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionMixturePropertyService } from '../../../../src/modules/solutions/services/solution-mixture-property.service';
import { SolutionSaltCatalog } from '../../../../src/modules/solutions/utils/solution-salt-catalog';

describe('SolutionMixturePropertyService', () => {
  const service = new SolutionMixturePropertyService();

  beforeEach(() => {
    SolutionSaltCatalog.resetCache();
  });

  it('returns the Magomedov mixture conductivity for NaCl + KCl', () => {
    const result = service.predict({
      components: [
        { solute: 'NaCl', massFraction: 0.05 },
        { solute: 'KCl', massFraction: 0.05 },
      ],
      temperatureK: 298.15,
      pressurePa: 101325,
    });
    expect(result.massFraction).toBeCloseTo(0.1);
    expect(result.thermalConductivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.thermalConductivity.value).toBeGreaterThan(0);
    expect(result.density.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.density.value).toBeGreaterThan(1000);
    expect(result.viscosity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.heatCapacity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.boilingTemperature.flag).toBe(PropertyRangeFlag.Refused);
    expect(result.boilingTemperature.value).toBeNull();
  });

  it('returns Laliberté mixture density for NaOH + KOH', () => {
    const result = service.predict({
      components: [
        { solute: 'NaOH', massFraction: 0.05 },
        { solute: 'KOH', massFraction: 0.05 },
      ],
      temperatureK: 298.15,
      pressurePa: 101325,
    });
    expect(result.density.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.density.message).toBe('model=laliberte-2009');
    expect(
      result.density.measuredNearby === null
      || typeof result.density.measuredNearby === 'object',
    ).toBe(true);
    expect(result.viscosity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.heatCapacity.flag).toBe(PropertyRangeFlag.InRange);
  });

  it('prefers a matching NaCl–KCl measurement', () => {
    const result = service.predict({
      components: [
        { solute: 'NaCl', massFraction: 0.067 },
        { solute: 'KCl', massFraction: 0.033 },
      ],
      temperatureK: 293.15,
      pressurePa: 101325,
    });
    expect(result.thermalConductivity.flag).toBe(PropertyRangeFlag.InRange);
    expect(result.thermalConductivity.message).toBe('measured');
    expect(result.thermalConductivity.value).toBeCloseTo(0.586);
    expect(result.thermalConductivity.measuredNearby).toBeUndefined();
  });

  it('rejects salts outside the catalogue, duplicates, and mass sums of 1', () => {
    expect(() => service.predict({
      components: [
        { solute: 'Sucrose', massFraction: 0.05 },
        { solute: 'NaCl', massFraction: 0.05 },
      ],
      temperatureK: 298.15,
      pressurePa: 101325,
    })).toThrow(BadRequestException);
    expect(() => service.predict({
      components: [
        { solute: 'NaCl', massFraction: 0.05 },
        { solute: 'NaCl', massFraction: 0.05 },
      ],
      temperatureK: 298.15,
      pressurePa: 101325,
    })).toThrow(BadRequestException);
    expect(() => service.predict({
      components: [
        { solute: 'NaCl', massFraction: 0.6 },
        { solute: 'KCl', massFraction: 0.4 },
      ],
      temperatureK: 298.15,
      pressurePa: 101325,
    })).toThrow(BadRequestException);
  });
});
