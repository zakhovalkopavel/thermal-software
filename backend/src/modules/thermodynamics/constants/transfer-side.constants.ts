import { FlowGeometry } from '../enums/flow-geometry.enum';

/** Flow geometries whose heat transfer is internal (duct, annulus, cavity, packed bed). */
export const INTERNAL_TRANSFER_GEOMETRIES: readonly FlowGeometry[] = [
  FlowGeometry.PIPE_CIRCULAR,
  FlowGeometry.PIPE_ANNULUS,
  FlowGeometry.DUCT_SQUARE,
  FlowGeometry.DUCT_RECTANGULAR,
  FlowGeometry.DUCT_TRIANGULAR,
  FlowGeometry.DUCT_TRIANGULAR_SCALENE,
  FlowGeometry.DUCT_ELLIPTICAL,
  FlowGeometry.DUCT_TRAPEZOIDAL,
  FlowGeometry.PARALLEL_PLATES,
  FlowGeometry.HELICAL_COIL,
  FlowGeometry.CORRUGATED_PIPE,
  FlowGeometry.RIBBED_CHANNEL,
  FlowGeometry.CONCENTRIC_CYLINDERS,
  FlowGeometry.CONCENTRIC_SPHERES,
  FlowGeometry.HORIZONTAL_CAVITY,
  FlowGeometry.VERTICAL_CAVITY,
  FlowGeometry.INCLINED_CAVITY,
  FlowGeometry.MIXED_PIPE_VERTICAL,
  FlowGeometry.PACKED_BED,
  FlowGeometry.PACKED_BED_CYLINDER,
  FlowGeometry.FLUIDIZED_BED,
  FlowGeometry.CONDENSATION_IN_TUBE,
  FlowGeometry.FLOW_BOILING_IN_TUBE,
];
