import type { Quantity } from '@/shared/units';
import type { PhaseConstants } from './phase-constants.type';

export type PhaseConstant = {
  key: keyof PhaseConstants;
  /** Symbol before the subscript, e.g. `T` of Tm. */
  symbol: string;
  subscript?: string;
  superscript?: string;
  /** Short name shown after the abbreviation, e.g. `melting point`. */
  name: string;
  unit?: string;
  quantity?: Quantity;
};
