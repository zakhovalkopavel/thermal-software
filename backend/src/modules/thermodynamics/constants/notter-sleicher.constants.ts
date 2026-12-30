/**
 * Notter–Sleicher liquid-metal Nu. RohsenowHartnettCho1998 (5.76)–(5.77).
 * Range 0.004 < Pr < 0.1, 10^4 < Re < 10^6.
 */
export const NOTTER_SLEICHER = {
  nuT0: 4.8,
  nuTCoeff: 0.0156,
  nuH0: 6.3,
  nuHCoeff: 0.0167,
  reExp: 0.85,
  prExp: 0.93,
  prMin: 0.004,
  prMax: 0.1,
  reMin: 1e4,
  reMax: 1e6,
} as const;
