import type { Quantity } from '@/shared/units';
import type { PhasePropertyKey } from './phase-property-key.type';

export type PhaseProperty = {
  key: PhasePropertyKey;
  /** Symbol before the subscript, e.g. `C` of Cp. */
  symbol: string;
  subscript?: string;
  /** Shown after the symbol when the symbol alone is ambiguous. */
  name?: string;
  unit?: string;
  quantity?: Quantity;
  axis: 'linear' | 'logarithmic';
};
