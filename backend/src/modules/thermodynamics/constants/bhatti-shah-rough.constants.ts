/**
 * Bhatti–Shah fully rough pipe Nu. RohsenowHartnettCho1998 Table 5.12.
 * Nikuradse Fanning friction, Table 5.9. a is the tube radius.
 */
export const BHATTI_SHAH_ROUGH = {
  nikuradseA: 3.48,
  nikuradseB: 1.737,
  reFactor: 4.5,
  reExp: 0.2,
  prExp07: 0.7,
  offset: 8.48,
  prMin: 0.5,
  prMax: 10,
  eOverDMin: 0.002,
  eOverDMax: 0.05,
  reMin: 1e4,
} as const;
