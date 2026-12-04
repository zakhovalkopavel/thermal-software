import type { GasCompoundConstants } from '../../../types/gas-compound-constants.type';
import type { PureGasPropertyRow } from '../../gases/types/pure-gas-property-row.type';
import type { OtherMaterialRequest } from './other-material-request.type';

export type OtherMaterialResultsProps = {
  request: OtherMaterialRequest;
  rows: PureGasPropertyRow[];
  constantsByGasId?: Record<string, GasCompoundConstants | undefined>;
};
