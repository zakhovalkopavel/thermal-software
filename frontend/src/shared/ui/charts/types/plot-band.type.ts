export type PlotBand = {
  from: number;
  to: number;
  label: string;
  color?: string;
  /** Keep the name when the band is too narrow for a horizontal label. */
  overflow?: boolean;
};
