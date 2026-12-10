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

  it('requires basis on quenchant-property', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.QuenchantProperty,
      {
        format: { id: HeatTreatmentDatasetKind.QuenchantProperty, version: 1 },
        id: 'prop-1',
        quenchant: 'NaCl-aq',
        property: 'density',
        T: 293.15,
        concentration: 0.1,
        value: 1070,
        unit: 'kg/m3',
        confidence: HeatTreatmentConfidence.Measured,
        basis: {},
      },
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'basis')).toBe(true);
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
