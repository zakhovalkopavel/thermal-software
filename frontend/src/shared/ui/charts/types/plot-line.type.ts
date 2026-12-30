export type PlotLine = {
  value: number;
  label: string;
  color?: string;
  /** Label of a vertical line: at the foot of the line, on the given side. */
  footLabelSide?: 'left' | 'right';
  dashStyle?: 'Solid' | 'Dash' | 'ShortDash' | 'ShortDot' | 'Dot';
};
