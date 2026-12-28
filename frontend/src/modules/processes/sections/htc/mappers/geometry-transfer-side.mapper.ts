import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { TransferSide } from '../types/transfer-side.type';

const INTERNAL_PREFIXES = ['pipe_', 'duct_', 'concentric_'];
const INTERNAL_KEYS = new Set([
  'parallel_plates',
  'helical_coil',
  'corrugated_pipe',
  'ribbed_channel',
  'horizontal_cavity',
  'vertical_cavity',
  'inclined_cavity',
  'mixed_pipe_vertical',
  'packed_bed',
  'packed_bed_cylinder',
  'fluidized_bed',
  'condensation_in_tube',
  'flow_boiling_in_tube',
]);

export function geometryTransferSide(geometry: FlowGeometryInfo | string): TransferSide {
  if (typeof geometry !== 'string' && geometry.transferSide) return geometry.transferSide;
  const key = typeof geometry === 'string' ? geometry : geometry.key;
  if (INTERNAL_KEYS.has(key) || INTERNAL_PREFIXES.some((prefix) => key.startsWith(prefix))) return 'internal';
  return 'external';
}
