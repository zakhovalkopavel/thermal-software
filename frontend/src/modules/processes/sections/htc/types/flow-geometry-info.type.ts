import type { TransferSide } from './transfer-side.type';

export type FlowGeometryInfo = {
  key: string;
  description: string;
  requiredDims: string[];
  optionalDims?: string[];
  transferSide?: TransferSide;
};
