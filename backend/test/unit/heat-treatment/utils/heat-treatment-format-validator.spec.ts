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

  it('accepts a solution-property-correlation record', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.SolutionPropertyCorrelation,
      {
        format: { id: HeatTreatmentDatasetKind.SolutionPropertyCorrelation, version: 1 },
        id: 'conde-cacl2-density',
        solute: 'CaCl2',
        property: 'density',
        equation: 'rho_sol=rho_H2O*sum rho_i*(xi/(1-xi))^i',
        coefficients: { rho: [1.0, 0.836014, -0.4363, 0.105642] },
        validRange: { concentrationMin: 0, concentrationMax: 0.6 },
        units: { density: 'kg/m3', concentration: '1' },
        confidence: HeatTreatmentConfidence.Fitted,
        basis: { ref: 'Conde2014', page: 9 },
      },
    );
    expect(result.ok).toBe(true);
  });

  it('accepts a solution-compound file of correlation rows', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.SolutionCompound,
      {
        format: { id: HeatTreatmentDatasetKind.SolutionCompound, version: 1 },
        id: 'CaCl2',
        solute: 'CaCl2',
        source: 'Conde2014',
        correlations: [
          {
            format: { id: HeatTreatmentDatasetKind.SolutionPropertyCorrelation, version: 1 },
            id: 'conde-cacl2-density',
            solute: 'CaCl2',
            property: 'density',
            equation: 'rho',
            coefficients: { rho: [1] },
            validRange: { concentrationMin: 0, concentrationMax: 0.6 },
            units: { density: 'kg/m3' },
            confidence: HeatTreatmentConfidence.Fitted,
            basis: { ref: 'Conde2014', page: 9 },
          },
        ],
      },
    );
    expect(result.ok).toBe(true);
  });

  it('rejects a calculated column on a solution-density-dataset row', () => {
    const result = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.SolutionDensityDataset,
      {
        format: { id: HeatTreatmentDatasetKind.SolutionDensityDataset, version: 1 },
        id: 'laliberte-alcl3-density',
        solute: 'AlCl3',
        property: 'density',
        equation: 'v_app',
        coefficients: { c0: 1, c1: 1, c2: 0, c3: 0, c4: 0 },
        validRange: {
          temperatureMinC: 25,
          temperatureMaxC: 25,
          massFractionMin: 0,
          massFractionMax: 0.2,
        },
        statistics: { correlationPointCount: 1 },
        references: [{ number: '23', text: 'Dolian' }],
        pages: [2],
        units: { densityKgM3: 'kg/m3' },
        confidence: HeatTreatmentConfidence.Measured,
        basis: { ref: 'LaliberteCooper2004', pages: [2] },
        rows: [{
          usedInFit: true,
          temperatureC: 25,
          massFraction: 0.0023,
          densityKgM3: 999.5,
          ref: '23',
          densityCalcKgM3: 999.04,
        }],
      },
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.path === 'rows[0].densityCalcKgM3')).toBe(true);
  });
});
