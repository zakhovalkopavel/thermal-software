import { CorrelationName } from '../types/correlation-name.type';
import { FlowRegime } from '../types/flow-regime.type';
import { FluidizedBedResult } from '../types/fluidized-bed-result.type';

export interface NusseltResult {
  Nu: number;
  h_W_m2K?: number;
  correlation: CorrelationName;
  regime: FlowRegime;
  isNatural: boolean;
  preferredRequested?: CorrelationName;
  preferredUsed: boolean;
  preferredRejectedReason?: string;
  warning?: string;
  rangeValid: boolean;
  fluidizedBed?: FluidizedBedResult;
}

