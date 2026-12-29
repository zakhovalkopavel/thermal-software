import type { HtcGeometrySketchLabel } from './htc-geometry-sketch-label.type';
import type { HtcGeometrySketchStroke } from './htc-geometry-sketch-stroke.type';

/** Line drawing of one object form with colour-matched dimension letters. */
export type HtcGeometrySketch = {
  viewBox: string;
  strokes: readonly HtcGeometrySketchStroke[];
  labels: readonly HtcGeometrySketchLabel[];
};
