import type { MaterialGroup } from './material-group.type';
import type { MaterialPickerKind } from './material-picker-kind.type';
import type { MaterialPickerSelection } from './material-picker-selection.type';

export type MaterialPickerProps = {
  kinds: MaterialPickerKind[];
  categories?: MaterialGroup[];
  excludeIds?: string[];
  value: MaterialPickerSelection | null;
  onChange: (selection: MaterialPickerSelection | null) => void;
  label?: string;
  size?: 'small' | 'medium';
  disabled?: boolean;
  /** When true, hide materials that have no thermal conductivity at all. */
  requireThermalConductivity?: boolean;
  /** When true, hide materials that cannot compute diffusivity a = λ/(ρ·Cp). */
  requireComputableDiffusivity?: boolean;
  /**
   * With `requireComputableDiffusivity`, only keep materials whose published λ
   * window covers this temperature [K].
   */
  lambdaAtTemperature_K?: number | null;
};
