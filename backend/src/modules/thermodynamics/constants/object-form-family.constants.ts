import { FlowGeometry } from '../enums/flow-geometry.enum';

/**
 * Object forms whose natural, forced, and mixed keys currently name a regime.
 * Calculation remaps the form from velocity, surface temperature, and Gr/Re².
 */
export const OBJECT_FORM_FAMILY = {
  [FlowGeometry.VERTICAL_PLATE]: {
    natural: FlowGeometry.VERTICAL_PLATE,
    mixed: FlowGeometry.MIXED_PLATE_VERTICAL,
    forced: FlowGeometry.FLAT_PLATE,
  },
  [FlowGeometry.SPHERE_NATURAL]: {
    natural: FlowGeometry.SPHERE_NATURAL,
    forced: FlowGeometry.SPHERE_FORCED,
  },
  [FlowGeometry.HORIZONTAL_CYLINDER]: {
    natural: FlowGeometry.HORIZONTAL_CYLINDER,
    forced: FlowGeometry.CYLINDER_CROSSFLOW,
  },
  [FlowGeometry.PIPE_CIRCULAR]: {
    natural: FlowGeometry.PIPE_CIRCULAR,
    mixed: FlowGeometry.MIXED_PIPE_VERTICAL,
    forced: FlowGeometry.PIPE_CIRCULAR,
  },
  [FlowGeometry.VERTICAL_CYLINDER]: {
    natural: FlowGeometry.VERTICAL_CYLINDER,
    mixed: FlowGeometry.MIXED_PLATE_VERTICAL,
    forced: FlowGeometry.CYLINDER_CROSSFLOW,
  },
  [FlowGeometry.HORIZONTAL_PLATE_HOT_UP]: {
    natural: FlowGeometry.HORIZONTAL_PLATE_HOT_UP,
    forced: FlowGeometry.FLAT_PLATE,
  },
  [FlowGeometry.HORIZONTAL_PLATE_HOT_DOWN]: {
    natural: FlowGeometry.HORIZONTAL_PLATE_HOT_DOWN,
    forced: FlowGeometry.FLAT_PLATE,
  },
  [FlowGeometry.INCLINED_PLATE]: {
    natural: FlowGeometry.INCLINED_PLATE,
    forced: FlowGeometry.FLAT_PLATE,
  },
} as const;
