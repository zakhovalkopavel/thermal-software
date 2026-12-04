import type { GasCompoundConstants } from '../../../types/gas-compound-constants.type';
import type { GasListEntry } from '../../../types/gas-list-entry.type';
import type { MaterialPhase } from '../../../types/material-phase.type';
import type { PureGasPropertyRow } from './pure-gas-property-row.type';
import type { PureGasRequest } from './pure-gas-request.type';

export type PureGasResultsProps = {
  request: PureGasRequest;
  rows: PureGasPropertyRow[];
  gasList: GasListEntry[];
  /** Live form unit — plot/table T axis follows this without recalculating. */
  temperatureUnit: 'C' | 'K';
  constantsByGasId?: Record<string, GasCompoundConstants | undefined>;
  /** Column filter; defaults to request.phase (gas/liquid). Pass solid from Other materials. */
  propertyPhase?: MaterialPhase;
};
