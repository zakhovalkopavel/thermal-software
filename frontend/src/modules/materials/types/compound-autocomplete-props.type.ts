import type { CompoundSelection } from './compound-selection.type';

export type CompoundAutocompleteProps = {
  value: CompoundSelection | null;
  onChange: (value: CompoundSelection | null) => void;
  label?: string;
  size?: 'small' | 'medium';
  disabled?: boolean;
  /** Include short fluid registry list in the same input (default true). */
  includeRegistry?: boolean;
  /** Restrict catalogue search to gas-capable compounds (default true). */
  gasesOnly?: boolean;
  /** Restrict catalogue search to liquid-capable compounds (default false). */
  liquidsOnly?: boolean;
  /** Restrict catalogue search to solids with Cp and published density (default false). */
  solidsOnly?: boolean;
  /** Compounds listed first, before the user types a query. */
  suggestions?: CompoundSelection[];
  /** Heading of the suggestions. */
  suggestionsLabel?: string;
  /** Registry keys / compound ids to hide (selected value always kept). */
  excludeIds?: string[];
};
