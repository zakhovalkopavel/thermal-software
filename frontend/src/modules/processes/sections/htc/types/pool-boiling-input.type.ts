import type { PoolBoilingKey } from './pool-boiling-key.type';

export type PoolBoilingInput = Partial<Record<PoolBoilingKey, number>> & {
  copperCylinder?: boolean;
};
