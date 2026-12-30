import type { Quantity } from '@/shared/units';

export type ChartAxis = {
  title: string;
  /** Values are in K or Pa and are shown in the application unit; replaces `unit`. */
  quantity?: Quantity;
  unit?: string;
  type?: 'linear' | 'logarithmic';
  min?: number;
  max?: number;
  opposite?: boolean;
};
