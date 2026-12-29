import { HTC_SKETCH } from '../constants/htc-sketch.constants';
import { HTC_SKETCH_DIM_COLOR as C } from '../constants/htc-sketch-dim-color.constants';
import type { HtcGeometrySketch } from '../types/htc-geometry-sketch.type';
import { HtcSketchIso as Iso } from '../utils/htc-sketch-iso';

const box = HTC_SKETCH.viewBox;

/** Dimension sketches for HTC object forms. Isometric views; letters match faces, radii and lengths. */
export const HTC_GEOMETRY_SKETCHES: Record<string, HtcGeometrySketch> = {
  pipe_circular: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(0, 0, 0, 36, 20, 78, 78)),
      { d: Iso.horizEllipse(0, 0, 36, 14, 78, 78) },
      { d: Iso.line(0, 0, 36, 20, 0, 36, 78, 78), color: C.a },
      { d: Iso.line(20, 0, 0, 20, 0, 36, 78, 78), color: C.L },
    ],
    labels: [
      { key: 'a', x: 104, y: 40, color: C.a },
      { key: 'L', x: 112, y: 64, color: C.L },
    ],
  },
  pipe_annulus: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(0, 0, 0, 30, 26, 78, 76)),
      { d: Iso.horizEllipse(0, 0, 30, 14, 78, 76) },
      { d: Iso.line(-10, 8, 30, 10, -8, 30, 78, 76), color: C.a },
      { d: Iso.line(-22, -12, 30, 22, 12, 30, 78, 76), color: C.b },
      { d: 'M84 40 A10 10 0 0 0 76 52' },
    ],
    labels: [
      { key: 'a', x: 96, y: 34, color: C.a },
      { key: 'b', x: 112, y: 56, color: C.b },
    ],
  },
  duct_square: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(32, 46, 32, 78, 56).left, C.a),
      Iso.paintFace(Iso.visibleBox(32, 46, 32, 78, 56).top, C.a),
      Iso.paintFace(Iso.visibleBox(32, 46, 32, 78, 56).right, C.L),
      { d: Iso.face([[6, 46, 6], [26, 46, 6], [26, 46, 26], [6, 46, 26]], 78, 56) },
    ],
    labels: [
      { key: 'a', x: 108, y: 90, color: C.a },
      { key: 'L', x: 108, y: 78, color: C.L },
    ],
  },
  duct_rectangular: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(44, 48, 26, 76, 56).top, C.a),
      Iso.paintFace(Iso.visibleBox(44, 48, 26, 76, 56).left, C.b),
      Iso.paintFace(Iso.visibleBox(44, 48, 26, 76, 56).right, C.L),
      { d: Iso.face([[6, 48, 5], [38, 48, 5], [38, 48, 21], [6, 48, 21]], 76, 56) },
    ],
    labels: [
      { key: 'a', x: 112, y: 90, color: C.a },
      { key: 'b', x: 128, y: 58, color: C.b },
      { key: 'L', x: 44, y: 88, color: C.L },
    ],
  },
  duct_triangular: {
    viewBox: box,
    strokes: [
      { d: Iso.polyline([[0, 0, 30], [34, 0, 0], [0, 0, 0]], 76, 62, true) },
      Iso.paintFace(Iso.face([[0, 44, 30], [34, 44, 0], [0, 44, 0]], 76, 62), C.a),
      { d: Iso.line(0, 0, 30, 0, 44, 30, 76, 62) },
      { d: Iso.line(34, 0, 0, 34, 44, 0, 76, 62) },
      { d: Iso.line(0, 0, 0, 0, 44, 0, 76, 62) },
      { d: Iso.line(4, 44, 4, 30, 44, 4, 76, 62) },
      { d: Iso.line(4, 44, 4, 4, 44, 26, 76, 62) },
      { d: Iso.line(4, 44, 26, 26, 44, 4, 76, 62) },
      { d: Iso.line(0, 44, 0, 34, 44, 0, 76, 62), color: C.a },
      { d: 'M78 34 A12 12 0 0 1 94 36', color: C['2φ'] },
    ],
    labels: [
      { key: 'a', x: 108, y: 94, color: C.a },
      { key: '2φ', x: 78, y: 28, color: C['2φ'] },
    ],
  },
  duct_triangular_scalene: {
    viewBox: box,
    strokes: [
      { d: Iso.polyline([[6, 0, 30], [40, 0, 6], [0, 0, 0]], 72, 58, true) },
      Iso.paintFace(Iso.face([[6, 42, 30], [40, 42, 6], [0, 42, 0]], 72, 58), C.a),
      { d: Iso.line(6, 0, 30, 6, 42, 30, 72, 58) },
      { d: Iso.line(40, 0, 6, 40, 42, 6, 72, 58) },
      { d: Iso.line(0, 0, 0, 0, 42, 0, 72, 58) },
      { d: Iso.line(6, 42, 30, 40, 42, 6, 72, 58), color: C.a },
      { d: Iso.line(40, 42, 6, 0, 42, 0, 72, 58), color: C.b },
      { d: Iso.line(0, 42, 0, 6, 42, 30, 72, 58), color: C.c },
    ],
    labels: [
      { key: 'a', x: 110, y: 50, color: C.a },
      { key: 'b', x: 96, y: 92, color: C.b },
      { key: 'c', x: 58, y: 58, color: C.c },
    ],
  },
  duct_elliptical: {
    viewBox: box,
    strokes: [
      { d: Iso.ellipseXZ(0, 44, 16, 26, 16, 78, 58) },
      { d: Iso.ellipseXZ(0, 0, 16, 26, 16, 78, 58) },
      { d: Iso.ellipseXZ(0, 44, 16, 18, 10, 78, 58) },
      { d: Iso.line(26, 0, 16, 26, 44, 16, 78, 58) },
      { d: Iso.line(-26, 0, 16, -26, 44, 16, 78, 58) },
      { d: Iso.line(0, 0, 32, 0, 44, 32, 78, 58) },
      { d: Iso.line(0, 44, 16, 26, 44, 16, 78, 58), color: C.a },
      { d: Iso.line(0, 44, 16, 0, 44, 32, 78, 58), color: C.b },
    ],
    labels: [
      { key: 'a', x: 114, y: 62, color: C.a },
      { key: 'b', x: 70, y: 28, color: C.b },
    ],
  },
  duct_trapezoidal: {
    viewBox: box,
    strokes: [
      { d: Iso.polyline([[-14, 0, 26], [14, 0, 26], [26, 0, 0], [-26, 0, 0]], 78, 58, true) },
      Iso.paintFace(Iso.face([[-14, 42, 26], [14, 42, 26], [26, 42, 0], [-26, 42, 0]], 78, 58), C.a),
      { d: Iso.line(-14, 0, 26, -14, 42, 26, 78, 58) },
      { d: Iso.line(14, 0, 26, 14, 42, 26, 78, 58) },
      { d: Iso.line(-26, 0, 0, -26, 42, 0, 78, 58) },
      { d: Iso.line(26, 0, 0, 26, 42, 0, 78, 58) },
      { d: Iso.line(-14, 42, 26, 14, 42, 26, 78, 58), color: C.a },
      { d: Iso.line(-26, 42, 0, 26, 42, 0, 78, 58), color: C.b },
      { d: Iso.line(0, 42, 26, 0, 42, 0, 78, 58), color: C.c },
    ],
    labels: [
      { key: 'a', x: 80, y: 28, color: C.a },
      { key: 'b', x: 80, y: 98, color: C.b },
      { key: 'c', x: 86, y: 62, color: C.c },
    ],
  },
  parallel_plates: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(52, 34, 5, 74, 78).top, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 5, 74, 78).left, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 5, 74, 78).right, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 5, 74, 78, 26).top, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 5, 74, 78, 26).left, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 5, 74, 78, 26).right, C.a),
      { d: Iso.line(52, 0, 5, 52, 0, 26, 74, 78), color: C.b },
    ],
    labels: [
      { key: 'a', x: 118, y: 94, color: C.a },
      { key: 'b', x: 128, y: 58, color: C.b },
    ],
  },
  helical_coil: {
    viewBox: box,
    strokes: [
      { d: Iso.helix(0, 0, 4, 26, 10, 3, 80, 86) },
      { d: Iso.line(0, 0, 8, 26, 0, 8, 80, 86), color: C.D_c },
      { d: Iso.line(26, 0, 8, 26, 0, 16, 80, 86), color: C.D },
    ],
    labels: [
      { key: 'D', x: 112, y: 58, color: C.D },
      { key: 'D_c', x: 84, y: 86, color: C.D_c },
    ],
  },
  corrugated_pipe: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.corrugatedCylinderX(0, 58, 0, 0, 15, 6, 56, 62)),
      { d: Iso.line(58, 0, 0, 58, 0, 15, 56, 62), color: C.a },
    ],
    labels: [{ key: 'a', x: 118, y: 50, color: C.a }],
  },
  ribbed_channel: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(50, 40, 26, 76, 56).left, C.b),
      Iso.paintFace(Iso.visibleBox(50, 40, 26, 76, 56).right, C.a),
      { d: Iso.face([[0, 0, 26], [50, 0, 26], [50, 40, 26], [0, 40, 26]], 76, 56) },
      Iso.paintFace(Iso.visibleBox(4, 28, 8, 76, 56, 0, 10, 6).top, C.e),
      Iso.paintFace(Iso.visibleBox(4, 28, 8, 76, 56, 0, 10, 6).left, C.e),
      Iso.paintFace(Iso.visibleBox(4, 28, 8, 76, 56, 0, 10, 6).right, C.e),
      ...Iso.paint(Iso.visibleBox(4, 28, 8, 76, 56, 0, 24, 6).outline),
      ...Iso.paint(Iso.visibleBox(4, 28, 8, 76, 56, 0, 38, 6).outline),
      { d: Iso.line(12, 20, 8, 26, 20, 8, 76, 56), color: C.p },
    ],
    labels: [
      { key: 'a', x: 112, y: 90, color: C.a },
      { key: 'b', x: 128, y: 58, color: C.b },
      { key: 'e', x: 64, y: 36, color: C.e },
      { key: 'p', x: 86, y: 42, color: C.p },
    ],
  },
  flat_plate: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(56, 32, 6, 74, 60).top, C.c),
      Iso.paintFace(Iso.visibleBox(56, 32, 6, 74, 60).left, C.c),
      Iso.paintFace(Iso.visibleBox(56, 32, 6, 74, 60).right, C.a),
    ],
    labels: [
      { key: 'c', x: 112, y: 90, color: C.c },
      { key: 'a', x: 50, y: 80, color: C.a },
    ],
  },
  flat_plate_rough: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(56, 32, 6, 74, 60).top, C.c),
      Iso.paintFace(Iso.visibleBox(56, 32, 6, 74, 60).left, C.c),
      Iso.paintFace(Iso.visibleBox(56, 32, 6, 74, 60).right, C.c),
      { d: Iso.polyline([[8, 8, 6], [14, 8, 10], [20, 8, 6], [26, 8, 10], [32, 8, 6], [38, 8, 10], [44, 8, 6]], 74, 60) },
    ],
    labels: [{ key: 'c', x: 112, y: 90, color: C.c }],
  },
  tube_bank_inline: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(-24, -14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(0, -14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(24, -14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(-24, 14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(0, 14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(24, 14, 0, 26, 9, 84, 78)),
      { d: Iso.line(0, -14, 26, 9, -14, 26, 84, 78), color: C.a },
      { d: Iso.line(-24, -14, 26, 0, -14, 26, 84, 78), color: C.S_T },
      { d: Iso.line(-24, -14, 26, -24, 14, 26, 84, 78), color: C.S_L },
    ],
    labels: [
      { key: 'a', x: 100, y: 46, color: C.a },
      { key: 'S_T', x: 66, y: 42, color: C.S_T },
      { key: 'S_L', x: 40, y: 70, color: C.S_L },
    ],
  },
  tube_bank_staggered: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(-24, -14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(0, -14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(24, -14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(-12, 14, 0, 26, 9, 84, 78)),
      ...Iso.paint(Iso.vertCylinder(12, 14, 0, 26, 9, 84, 78)),
      { d: Iso.line(0, -14, 26, 9, -14, 26, 84, 78), color: C.a },
      { d: Iso.line(-24, -14, 26, 0, -14, 26, 84, 78), color: C.S_T },
      { d: Iso.line(-24, -14, 26, -12, 14, 26, 84, 78), color: C.S_L },
    ],
    labels: [
      { key: 'a', x: 100, y: 46, color: C.a },
      { key: 'S_T', x: 66, y: 42, color: C.S_T },
      { key: 'S_L', x: 42, y: 72, color: C.S_L },
    ],
  },
  cone_crossflow: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.cone(0, 0, 0, 42, 26, 80, 82)),
      { d: Iso.line(0, 0, 0, 26, 0, 0, 80, 82), color: C.a },
    ],
    labels: [{ key: 'a', x: 108, y: 88, color: C.a }],
  },
  elliptical_cylinder: {
    viewBox: box,
    strokes: [
      { d: Iso.ellipseXY(0, 0, 30, 28, 16, 80, 76) },
      { d: Iso.ellipseXY(0, 0, 0, 28, 16, 80, 76) },
      { d: Iso.line(28, 0, 0, 28, 0, 30, 80, 76) },
      { d: Iso.line(-28, 0, 0, -28, 0, 30, 80, 76) },
      { d: Iso.line(0, 0, 30, 28, 0, 30, 80, 76), color: C.a },
      { d: Iso.line(0, 0, 30, 0, 16, 30, 80, 76), color: C.b },
    ],
    labels: [
      { key: 'a', x: 116, y: 48, color: C.a },
      { key: 'b', x: 66, y: 30, color: C.b },
    ],
  },
  vertical_plate: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(30, 7, 52, 82, 64).left, C.a),
      Iso.paintFace(Iso.visibleBox(30, 7, 52, 82, 64).right, C.b),
      Iso.paintFace(Iso.visibleBox(30, 7, 52, 82, 64).top, C.a),
    ],
    labels: [
      { key: 'b', x: 118, y: 48, color: C.b },
      { key: 'a', x: 104, y: 98, color: C.a },
    ],
  },
  vertical_cylinder: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(0, 0, 0, 42, 20, 78, 84)),
      { d: Iso.line(20, 0, 0, 20, 0, 42, 78, 84), color: C.b },
      { d: Iso.line(0, 0, 42, 20, 0, 42, 78, 84), color: C.a },
    ],
    labels: [
      { key: 'b', x: 112, y: 62, color: C.b },
      { key: 'a', x: 102, y: 38, color: C.a },
    ],
  },
  horizontal_cylinder: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.horizCylinderX(0, 54, 0, 0, 18, 58, 62)),
      { d: Iso.line(54, 0, 0, 54, 0, 18, 58, 62), color: C.a },
    ],
    labels: [{ key: 'a', x: 118, y: 50, color: C.a }],
  },
  horizontal_plate_hot_up: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(52, 34, 6, 74, 64).top, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 6, 74, 64).left, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 6, 74, 64).right, C.b),
      { d: 'M80 32 l8 -14 8 14' },
    ],
    labels: [
      { key: 'a', x: 114, y: 90, color: C.a },
      { key: 'b', x: 50, y: 82, color: C.b },
    ],
  },
  horizontal_plate_hot_down: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(52, 34, 6, 74, 54).top, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 6, 74, 54).left, C.a),
      Iso.paintFace(Iso.visibleBox(52, 34, 6, 74, 54).right, C.b),
      { d: 'M80 90 l8 14 8 -14' },
    ],
    labels: [
      { key: 'a', x: 114, y: 80, color: C.a },
      { key: 'b', x: 50, y: 72, color: C.b },
    ],
  },
  inclined_plate: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.face([[10, 30, 6], [18, 30, 6], [36, 30, 50], [28, 30, 50]], 50, 84), C.b),
      Iso.paintFace(Iso.face([[18, 30, 6], [18, 6, 6], [36, 6, 50], [36, 30, 50]], 50, 84), C.b),
      Iso.paintFace(Iso.face([[28, 30, 50], [36, 30, 50], [36, 6, 50], [28, 6, 50]], 50, 84), C.b),
      { d: Iso.line(10, 30, 6, 10, 30, 52, 50, 84) },
      { d: 'M42 96 h28' },
      { d: 'M52 96 A14 14 0 0 0 60 84', color: C.angle },
    ],
    labels: [
      { key: 'b', x: 112, y: 40, color: C.b },
      { key: 'angle', x: 24, y: 92, color: C.angle },
    ],
  },
  sphere_natural: {
    viewBox: box,
    strokes: [
      { d: Iso.sphere(0, 0, 0, 28, 80, 56) },
      { d: Iso.line(0, 0, 0, 28, 0, 0, 80, 56), color: C.a },
    ],
    labels: [{ key: 'a', x: 114, y: 52, color: C.a }],
  },
  sphere_forced: {
    viewBox: box,
    strokes: [
      { d: Iso.sphere(0, 0, 0, 28, 80, 56) },
      { d: Iso.line(0, 0, 0, 28, 0, 0, 80, 56), color: C.a },
    ],
    labels: [{ key: 'a', x: 114, y: 52, color: C.a }],
  },
  concentric_cylinders: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(0, 0, 0, 32, 28, 80, 80)),
      { d: Iso.horizEllipse(0, 0, 32, 15, 80, 80) },
      { d: Iso.line(0, 0, 32, 9, -11, 32, 80, 80), color: C.a },
      { d: Iso.line(0, 0, 32, 20, 16, 32, 80, 80), color: C.b },
      { d: 'M86 46 A11 11 0 0 0 92 58' },
    ],
    labels: [
      { key: 'a', x: 96, y: 36, color: C.a },
      { key: 'b', x: 114, y: 62, color: C.b },
    ],
  },
  concentric_spheres: {
    viewBox: box,
    strokes: [
      { d: Iso.sphere(0, 0, 0, 32, 80, 56) },
      { d: Iso.sphere(0, 0, 0, 16, 80, 56) },
      { d: Iso.line(0, 0, 0, 9, -11, 0, 80, 56), color: C.a },
      { d: Iso.line(0, 0, 0, 22, 16, 0, 80, 56), color: C.b },
      { d: 'M86 50 A11 11 0 0 0 92 62' },
    ],
    labels: [
      { key: 'a', x: 94, y: 40, color: C.a },
      { key: 'b', x: 114, y: 70, color: C.b },
    ],
  },
  horizontal_cavity: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(48, 36, 22, 76, 58).right, C.b),
      Iso.paintFace(Iso.visibleBox(48, 36, 22, 76, 58).left, C.a),
      Iso.paintFace(Iso.visibleBox(48, 36, 22, 76, 58).top, C.b),
      { d: Iso.face([[6, 36, 4], [42, 36, 4], [42, 36, 18], [6, 36, 18]], 76, 58) },
    ],
    labels: [
      { key: 'b', x: 50, y: 90, color: C.b },
      { key: 'a', x: 128, y: 58, color: C.a },
    ],
  },
  vertical_cavity: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.visibleBox(38, 26, 48, 78, 58).left, C.a),
      Iso.paintFace(Iso.visibleBox(38, 26, 48, 78, 58).right, C.b),
      Iso.paintFace(Iso.visibleBox(38, 26, 48, 78, 58).top, C.a),
      { d: Iso.face([[6, 26, 6], [32, 26, 6], [32, 26, 42], [6, 26, 42]], 78, 58) },
    ],
    labels: [
      { key: 'a', x: 108, y: 96, color: C.a },
      { key: 'b', x: 122, y: 48, color: C.b },
    ],
  },
  inclined_cavity: {
    viewBox: box,
    strokes: [
      Iso.paintFace(Iso.face([[4, 24, 8], [40, 24, 28], [40, 4, 28], [4, 4, 8]], 48, 78), C.b),
      Iso.paintFace(Iso.face([[4, 24, 20], [40, 24, 40], [40, 4, 40], [4, 4, 20]], 48, 78), C.b),
      { d: Iso.line(4, 24, 8, 4, 24, 20, 48, 78), color: C.a },
      { d: Iso.line(40, 24, 28, 40, 24, 40, 48, 78), color: C.a },
      { d: Iso.line(4, 4, 8, 4, 4, 20, 48, 78) },
      { d: Iso.line(40, 4, 28, 40, 4, 40, 48, 78) },
      { d: 'M34 98 h26' },
      { d: 'M44 98 A14 14 0 0 0 54 88', color: C.angle },
    ],
    labels: [
      { key: 'a', x: 34, y: 62, color: C.a },
      { key: 'b', x: 112, y: 40, color: C.b },
      { key: 'angle', x: 22, y: 94, color: C.angle },
    ],
  },
  packed_bed: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.wireBox(56, 40, 46, 72, 54)),
      { d: Iso.sphere(14, 12, 16, 8, 72, 54) },
      { d: Iso.sphere(30, 10, 14, 8, 72, 54) },
      { d: Iso.sphere(22, 22, 28, 8, 72, 54) },
      { d: Iso.sphere(40, 18, 26, 8, 72, 54) },
      { d: Iso.sphere(28, 28, 14, 12, 72, 54) },
      { d: Iso.sphereDiameter(28, 28, 14, 12, 72, 54), color: C.a },
    ],
    labels: [
      { key: 'a', x: 112, y: 70, color: C.a },
      { key: 'ε', x: 78, y: 106, color: C.ε },
    ],
  },
  packed_bed_cylinder: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.wireBox(56, 40, 46, 72, 54)),
      ...Iso.paint(Iso.vertCylinder(14, 12, 8, 24, 8, 72, 54)),
      ...Iso.paint(Iso.vertCylinder(32, 10, 8, 24, 8, 72, 54)),
      ...Iso.paint(Iso.vertCylinder(18, 24, 8, 24, 8, 72, 54)),
      ...Iso.paint(Iso.vertCylinder(34, 26, 6, 28, 11, 72, 54)),
      { d: Iso.line(23, 26, 28, 45, 26, 28, 72, 54), color: C.a },
    ],
    labels: [
      { key: 'a', x: 116, y: 52, color: C.a },
      { key: 'ε', x: 78, y: 106, color: C.ε },
    ],
  },
  fluidized_bed: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.wireBox(52, 38, 50, 74, 56)),
      { d: Iso.sphere(12, 10, 14, 7, 74, 56) },
      { d: Iso.sphere(32, 8, 28, 7, 74, 56) },
      { d: Iso.sphere(16, 24, 22, 7, 74, 56) },
      { d: Iso.sphere(30, 22, 30, 12, 74, 56) },
      { d: Iso.sphereDiameter(30, 22, 30, 12, 74, 56), color: C.a },
    ],
    labels: [{ key: 'a', x: 112, y: 48, color: C.a }],
  },
  rotating_disk: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(0, 0, 0, 8, 28, 80, 64)),
      { d: Iso.line(0, 0, 8, 28, 0, 8, 80, 64), color: C.a },
      { d: 'M112 44 a14 14 0 0 1 6 16', color: C.ω },
    ],
    labels: [
      { key: 'a', x: 112, y: 48, color: C.a },
      { key: 'ω', x: 124, y: 40, color: C.ω },
    ],
  },
  rotating_cylinder: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(0, 0, 0, 36, 20, 74, 80)),
      { d: Iso.line(0, 0, 36, 20, 0, 36, 74, 80), color: C.a },
      { d: 'M112 40 a14 14 0 0 1 6 18', color: C.ω },
    ],
    labels: [
      { key: 'a', x: 100, y: 40, color: C.a },
      { key: 'ω', x: 124, y: 38, color: C.ω },
    ],
  },
  impinging_jet_single: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(32, 18, 36, 50, 8, 48, 92)),
      { d: Iso.line(24, 18, 50, 40, 18, 50, 48, 92), color: C.d_jet },
      { d: Iso.line(32, 18, 36, 32, 18, 5, 48, 92), color: C.H },
      Iso.paintFace(Iso.visibleBox(64, 36, 5, 48, 92).top, C.r),
      Iso.paintFace(Iso.visibleBox(64, 36, 5, 48, 92).left, C.r),
      Iso.paintFace(Iso.visibleBox(64, 36, 5, 48, 92).right, C.r),
      { d: Iso.line(32, 18, 5, 52, 18, 5, 48, 92), color: C.r },
    ],
    labels: [
      { key: 'd_jet', x: 96, y: 22, color: C.d_jet },
      { key: 'H', x: 84, y: 62, color: C.H },
      { key: 'r', x: 118, y: 96, color: C.r },
    ],
  },
  impinging_jet_array: {
    viewBox: box,
    strokes: [
      ...Iso.paint(Iso.vertCylinder(16, 16, 36, 50, 6, 38, 90)),
      ...Iso.paint(Iso.vertCylinder(40, 16, 36, 50, 6, 38, 90)),
      ...Iso.paint(Iso.vertCylinder(64, 16, 36, 50, 6, 38, 90)),
      { d: Iso.line(10, 16, 50, 22, 16, 50, 38, 90), color: C.d_jet },
      { d: Iso.line(40, 16, 36, 40, 16, 5, 38, 90), color: C.H },
      Iso.paintFace(Iso.visibleBox(80, 32, 5, 38, 90).top, C.f_jet),
      Iso.paintFace(Iso.visibleBox(80, 32, 5, 38, 90).left, C.f_jet),
      Iso.paintFace(Iso.visibleBox(80, 32, 5, 38, 90).right, C.f_jet),
      { d: Iso.line(16, 16, 50, 40, 16, 50, 38, 90), color: C.f_jet },
    ],
    labels: [
      { key: 'd_jet', x: 40, y: 20, color: C.d_jet },
      { key: 'H', x: 86, y: 62, color: C.H },
      { key: 'f_jet', x: 92, y: 104, color: C.f_jet },
    ],
  },
};
