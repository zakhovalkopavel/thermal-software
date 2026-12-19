import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { SolutionMeasurements } from '../../../../src/modules/heat-treatment/utils/solution-measurements';
import { SolutionMolality } from '../../../../src/modules/heat-treatment/utils/solution-molality';

const ATMOSPHERE_PA = 101325;

describe('SolutionMeasurements', () => {
  beforeEach(() => {
    SolutionDataStore.resetCache();
  });

  it('converts Laliberté viscosity from mPa·s and water–salt viscosity stays Pa·s', () => {
    const rows = SolutionMeasurements.list('NaCl', 'viscosity', ATMOSPHERE_PA);
    const waterSalt = rows.find((row) => (
      row.source === 'water-salt-solutions'
      && Math.abs(row.massFraction - 0.1) < 1e-12
    ));
    expect(waterSalt?.temperatureK).toBeCloseTo(293.15, 8);
    expect(waterSalt?.value).toBeCloseTo(0.001193, 9);
    const laliberte = rows.find((row) => row.source === 'laliberte-2009');
    expect(laliberte?.value).toBeGreaterThan(0);
    expect(laliberte?.value).toBeLessThan(0.02);
  });

  it('converts Laliberté heat capacity from kJ/(kg·K) to J/(kg·K)', () => {
    const rows = SolutionMeasurements.list('NaCl', 'heatCapacity', ATMOSPHERE_PA);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].value).toBeGreaterThan(1000);
    expect(rows[0].unit).toBe('J/(kg.K)');
  });

  it('replaces a refused calculation with a matching measurement', () => {
    const completed = SolutionMeasurements.complete(
      'viscosity',
      {
        solute: 'NaCl',
        massFraction: 0.1,
        temperatureK: 293.15,
        pressurePa: ATMOSPHERE_PA,
      },
      { flag: PropertyRangeFlag.Refused, value: null, message: 'out of range', measuredNearby: null },
      true,
    );
    expect(completed.flag).toBe(PropertyRangeFlag.InRange);
    expect(completed.value).toBeCloseTo(0.001193, 9);
    expect(completed.measuredNearby).toBeUndefined();
  });

  it('flattens Matubayasi molality groups and Aseyev mass-percent groups', () => {
    const rows = SolutionMeasurements.list('NaCl', 'surfaceTension', ATMOSPHERE_PA);
    expect(rows.some((row) => row.source === 'matubayasi2013')).toBe(true);
    expect(rows.some((row) => row.source === 'aseyev-properties')).toBe(true);
    expect(rows.every((row) => row.unit === 'N/m')).toBe(true);
  });

  it('sets value to null when refused and keeps the closest measurement', () => {
    const completed = SolutionMeasurements.complete(
      'viscosity',
      {
        solute: 'NaCl',
        massFraction: 0.1,
        temperatureK: 200,
        pressurePa: ATMOSPHERE_PA,
      },
      { flag: PropertyRangeFlag.Refused, value: null, message: 'out of range', measuredNearby: null },
      true,
    );
    expect(completed.flag).toBe(PropertyRangeFlag.Refused);
    expect(completed.value).toBeNull();
    expect(completed.measuredNearby?.temperatureK).toEqual(expect.any(Number));
    expect(completed.measuredNearby?.massFraction).toEqual(expect.any(Number));
  });

  it('keeps measuredNearby when a forced calculation is not replaced by a measurement', () => {
    const completed = SolutionMeasurements.complete(
      'viscosity',
      {
        solute: 'NaCl',
        massFraction: 0.1,
        temperatureK: 293.15,
        pressurePa: ATMOSPHERE_PA,
      },
      {
        flag: PropertyRangeFlag.InRange,
        value: 0.0012,
        message: 'model=laliberte-2009',
        measuredNearby: null,
      },
      false,
    );
    expect(completed.value).toBeCloseTo(0.0012, 9);
    expect(completed.measuredNearby?.value).toBeCloseTo(0.001193, 9);
  });
});

describe('SolutionMolality', () => {
  it('round-trips NaCl mass fraction and molality', () => {
    SolutionDataStore.resetCache();
    const molality = SolutionMolality.fromMassFraction('NaCl', 0.1);
    expect(molality).toBeGreaterThan(1);
    const massFraction = SolutionMolality.toMassFraction('NaCl', molality as number);
    expect(massFraction).toBeCloseTo(0.1, 8);
  });
});
