export const HTC_BOILING_CURVE = {
  coefficientTitle: 'HTC over T',
  fluxTitle: 'Heat flux over T',
  temperatureAxis: 'Wall temperature T',
  superheatAxis: 'Wall superheat above boiling',
  lines: {
    saturation: 'saturation',
    saturationOnset: 'saturation, boiling',
    onset: 'boiling',
    peak: 'peak flux',
    minimum: 'film',
    developedStart: 'T II',
    developedEnd: 'T I',
  },
  /** Two boundaries closer than this are drawn as one line [K]. */
  coincide_K: 1,
  saturationColor: '#1565c0',
  switchColor: '#424242',
  /** Free space before the curve, as a share of its length, for the saturation label. */
  axisMarginShare: 0.05,
  /** Regime names are left out of bands narrower than this share of the axis. */
  labelledBandShare: 0.12,
  formKey: 'form',
  formLabel: 'Values from the form',
  conditionsLabel: 'Conditions',
  suggestedGroup: 'Measured data available',
  curveName: 'Calculated',
  peakName: 'Peak heat flux',
  minimumName: 'Minimum of film boiling',
  noMeasured: 'No measured points at this pressure, bath and wall.',
  noMeasuredFluid: 'There is no measured data for this liquid.',
  formWallUsed: 'The wall of this test is not stated or has no stored properties. The curve uses the wall from the form.',
  caption: 'Measured points are shown for the same pressure (±5 %) and bath subcooling (±5 K). '
    + 'Grey points are from another wall.',
  linesCaption: ' The dotted line is saturation; dashed lines are the regime switches. '
    + 'Developed nucleate boiling is the self-regulated interval, from T II to T I when both are known, '
    + 'otherwise up to the peak flux. '
    + 'Below the start of boiling the curve is natural convection in a still bath.',
  pointsCaption: 'q1, T1, q2 and T2 name the algorithm of the heat flux and of the wall temperature.',
  developedWindow: 'Developed nucleate',
  /** Measured points are drawn when their pressure differs from the curve by at most this fraction. */
  pressureTolerance: 0.05,
  subcoolingTolerance_K: 5,
  subcoolingStep_K: 5,
  pressureDigits: 2,
  pascalPerBar: 1e5,
  saturatedBelow_K: 2.5,
  tubeGeometry: 'horizontal tube',
  cylinderGeometries: ['horizontal_cylinder', 'film_boiling_horizontal_cylinder'] as readonly string[],
  minimumKind: 'minimum-film',
  /** Peak flux without a wall temperature: kept in the dataset, not drawn. */
  peakKind: 'critical-flux',
  height: 540,
  measuredRadius: 3,
  otherWallColors: ['#9e9e9e', '#bdbdbd', '#78909c', '#b0a199'],
  sameWallColors: ['#e65100', '#2e7d32', '#6a1b9a', '#00838f', '#9e9d24', '#ad1457', '#4e342e'],
} as const;
