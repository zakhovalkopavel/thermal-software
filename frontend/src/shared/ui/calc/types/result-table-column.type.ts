import type { ReactNode } from 'react';
import type { Quantity } from '@/shared/units';

export type ResultTableColumn<T> = {
  key: string;
  label: ReactNode;
  unit?: string;
  /** The value is in K or Pa and is shown in the application unit; replaces `unit`. */
  quantity?: Quantity;
  digits?: number;
  align?: 'left' | 'right' | 'center';
  render?: (row: T) => ReactNode;
};
