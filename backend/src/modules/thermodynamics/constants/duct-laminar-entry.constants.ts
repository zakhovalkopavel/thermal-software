/**
 * Developing laminar mean Nu. RohsenowHartnettCho1998 (5.58), (5.210), (5.213).
 * (5.58) prints −1; the two branches jump at x* = 0.03 and the far field is 4.364.
 */
export const DUCT_LAMINAR_ENTRY = {
  circularLead: 1.953,
  circularLimit: 4.364,
  circularTail: 0.0722,
  circularSplit: 0.03,
  platesTLead: 1.849,
  platesTMidAdd: 0.6,
  platesTLimit: 7.541,
  platesTTail: 0.0235,
  platesTSplit1: 0.0005,
  platesTSplit2: 0.006,
  platesHLead: 2.236,
  platesHMidAdd: 0.9,
  platesHLimit: 8.235,
  platesHTail: 0.0364,
  platesHSplit1: 0.001,
  platesHSplit2: 0.01,
  graetzExp: -1 / 3,
} as const;
