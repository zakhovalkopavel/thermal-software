import type { PlotBand, PlotLine } from '@/shared/ui/charts';

/** Vertical lines and named ranges of the regimes on the temperature axis. */
export type HtcRegimeMarks = { lines: PlotLine[]; bands: PlotBand[] };
