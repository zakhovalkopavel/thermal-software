export const SOLUTIONS_UI = {
  defaultTemperature_C: 25,
  defaultPressure_atm: 1,
  defaultMassPercent: 10,
  maxSalts: 6,
  massPercentUnit: 'wt%',
  saltPickerHint:
    'The picker lists salts covered by a solution method, a measured property, or a confirmed phase diagram.',
  sweepPointCount: 21,
  defaultPlotProperty: 'density',
  calculatedSeriesName: 'Calculated',
  measuredSeriesName: 'Measured',
  calculatedSeriesColorIndex: 0,
  measuredSeriesColorIndex: 1,
  sweepTemperaturePad_K: 20,
  sweepMinTemperatureSpan_K: 1,
  sweepFallbackMassFraction: 0.3,
  sweepMinMassFractionSpan: 0.01,
} as const;
