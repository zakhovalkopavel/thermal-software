import { HeatTreatmentConfidence } from '../../../../src/modules/heat-treatment/enums/heat-treatment-confidence.enum';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentFormatValidator } from '../../../../src/modules/heat-treatment/utils/heat-treatment-format-validator';

describe('HeatTreatmentFormatValidator', () => {
  const baseCurve = {
    format: { id: HeatTreatmentDatasetKind.QuenchCoolingCurve, version: 1 },
    id: 'fixture-curve-1',
    quenchant: 'water',
    bathTemperature: 293.15,
    agitation: 'none',
    probe: { material: 'Inconel', diameter: 0.0125, length: 0.06 },
    initialTemperature: 1123.15,
    series: [{ t: 0, T: 1123.15 }, { t: 1, T: 1100 }],
    confidence: HeatTreatmentConfidence.Digitised,
    ref: 'ExampleRef',
    page: 1,
  };

  it('accepts a minimal valid cooling curve', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.QuenchCoolingCurve,
      baseCurve,
    );
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('rejects missing confidence', () => {
    const { confidence: _c, ...without } = baseCurve;
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.QuenchCoolingCurve,
      without,
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'confidence')).toBe(true);
  });

  it('rejects empty series', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.QuenchCoolingCurve,
      { ...baseCurve, series: [] },
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'series')).toBe(true);
  });

  it('rejects wrong format id', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.QuenchCoolingCurve,
      { ...baseCurve, format: { id: 'other', version: 1 } },
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'format.id')).toBe(true);
  });

  it('requires dataset-level basis on water-salt-solution', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.WaterSaltSolution,
      {
        format: { id: HeatTreatmentDatasetKind.WaterSaltSolution, version: 1 },
        id: 'a2-nacl',
        quenchant: 'NaCl',
        T: 293.15,
        confidence: HeatTreatmentConfidence.Measured,
        basis: {},
        units: { density: 'kg/m3' },
        rows: [{ concentration: 0.1, density: 1070 }],
      },
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'basis')).toBe(true);
  });

  it('accepts a salt-grouped water-salt-solution file', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.WaterSaltSolution,
      {
        format: { id: HeatTreatmentDatasetKind.WaterSaltSolution, version: 1 },
        id: 'a2-nacl',
        quenchant: 'NaCl',
        T: 293.15,
        confidence: HeatTreatmentConfidence.Measured,
        basis: { ref: 'ConcentrativePropertiesHandbook', page: 21 },
        units: {
          density: 'kg/m3',
          viscosity: 'Pa·s',
          freezingPointDepression: 'K',
        },
        rows: [
          {
            concentration: 0.2,
            density: 1147.8,
            viscosity: 0.001557,
            freezingPointDepression: 16.46,
          },
        ],
      },
    );
    expect(result.ok).toBe(true);
  });

  it('accepts a quenchant-grouped cooling-time table', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.QuenchCoolingTimeTable,
      {
        format: { id: HeatTreatmentDatasetKind.QuenchCoolingTimeTable, version: 1 },
        id: 'water',
        quenchant: 'water',
        concentration: 0,
        confidence: HeatTreatmentConfidence.Measured,
        basis: { ref: 'FrenchHamill1929', page: 8 },
        units: {
          concentration: '1',
          temperature: 'K',
          targetTemperature: 'K',
          timeSurface: 's',
          timeCenter: 's',
        },
        rows: [
          {
            concentration: 0,
            temperature: 293.15,
            targetTemperature: 473.15,
            timeSurface: 1.2,
            timeCenter: 8.6,
          },
        ],
      },
    );
    expect(result.ok).toBe(true);
  });

  it('accepts index with empty kinds', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.Index,
      {
        format: { id: HeatTreatmentDatasetKind.Index, version: 1 },
        kinds: {
          [HeatTreatmentDatasetKind.QuenchCoolingCurve]: { entries: {} },
        },
      },
    );
    expect(result.ok).toBe(true);
  });
});
