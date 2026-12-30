/** Display unit: canonical = display · factor + offset (canonical units are K and Pa). */
export type UnitScale = {
  symbol: string;
  factor: number;
  offset: number;
};
