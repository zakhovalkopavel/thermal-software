import type { CorrelationComparison } from './correlation-comparison.type';
import type { RankedCorrelation } from './ranked-correlation.type';
import type { RegimeHint } from './regime-hint.type';
import type { TransferSide } from './transfer-side.type';
import type { FluidizedBedResult } from './fluidized-bed-result.type';

export type DimensionlessResult = {
  Re: number;
  Pr: number;
  Gr: number;
  Ra: number;
  Nu: number;
  h_W_m2K: number;
  correlation: string;
  regime: string;
  isNatural: boolean;
  preferredRequested?: string;
  preferredUsed?: boolean;
  preferredRejectedReason?: string;
  rangeValid: boolean;
  warning?: string;
  /** Present when `compareAll` or `compareKeys` was requested. */
  allCorrelations?: Record<string, CorrelationComparison>;
  transferSide?: TransferSide;
  regimeHint?: RegimeHint;
  correlations?: RankedCorrelation[];
  h_conv_W_m2K?: number;
  h_rad_W_m2K?: number;
  shareConv?: number;
  shareRad?: number;
  meanBeamLength_m?: number;
  radiationSkippedReason?: string;
  fluidizedBed?: FluidizedBedResult;
};
