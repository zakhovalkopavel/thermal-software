export type QuantityUnit = {
  symbol: string;
  /** Canonical value (K, Pa) → value in the display unit. */
  toDisplay: (canonical: number) => number;
  /** Value typed in the display unit → canonical value. */
  fromInput: (display: number) => number;
};
