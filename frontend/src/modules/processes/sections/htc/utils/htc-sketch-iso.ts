import type { HtcGeometrySketchStroke } from '../types/htc-geometry-sketch-stroke.type';

/** Isometric projection helpers for HTC geometry sketches. */
export class HtcSketchIso {
  private static readonly COS30 = 0.86602540378;
  private static readonly SIN30 = 0.5;
  private static readonly ROOT2 = Math.SQRT2;

  static project(x: number, y: number, z: number, ox: number, oy: number): [number, number] {
    return [
      HtcSketchIso.round(ox + (x - y) * HtcSketchIso.COS30),
      HtcSketchIso.round(oy + (x + y) * HtcSketchIso.SIN30 - z),
    ];
  }

  static line(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    ox: number,
    oy: number,
  ): string {
    const a = HtcSketchIso.project(x1, y1, z1, ox, oy);
    const b = HtcSketchIso.project(x2, y2, z2, ox, oy);
    return `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`;
  }

  static polyline(
    points: ReadonlyArray<readonly [number, number, number]>,
    ox: number,
    oy: number,
    close = false,
  ): string {
    const projected = points.map(([x, y, z]) => HtcSketchIso.project(x, y, z, ox, oy));
    const [first, ...rest] = projected;
    const body = rest.map(([x, y]) => `L${x} ${y}`).join(' ');
    return `M${first[0]} ${first[1]} ${body}${close ? ' Z' : ''}`;
  }

  static face(points: ReadonlyArray<readonly [number, number, number]>, ox: number, oy: number): string {
    return HtcSketchIso.polyline(points, ox, oy, true);
  }

  static horizEllipse(cx: number, cy: number, cz: number, r: number, ox: number, oy: number): string {
    return HtcSketchIso.ellipseXY(cx, cy, cz, r, r, ox, oy);
  }

  static ellipseXY(
    cx: number,
    cy: number,
    cz: number,
    ax: number,
    ay: number,
    ox: number,
    oy: number,
  ): string {
    return HtcSketchIso.sampledEllipse((t) => [cx + ax * Math.cos(t), cy + ay * Math.sin(t), cz], ox, oy);
  }

  static ellipseXZ(
    cx: number,
    cy: number,
    cz: number,
    ax: number,
    az: number,
    ox: number,
    oy: number,
  ): string {
    return HtcSketchIso.sampledEllipse((t) => [cx + ax * Math.cos(t), cy, cz + az * Math.sin(t)], ox, oy);
  }

  static sphere(cx: number, cy: number, cz: number, r: number, ox: number, oy: number): string {
    const [sx, sy] = HtcSketchIso.project(cx, cy, cz, ox, oy);
    const radius = HtcSketchIso.round(r);
    return `M${sx - radius} ${sy} a${radius} ${radius} 0 1 0 ${radius * 2} 0 a${radius} ${radius} 0 1 0 ${-radius * 2} 0`;
  }

  static sphereDiameter(
    cx: number,
    cy: number,
    cz: number,
    r: number,
    ox: number,
    oy: number,
  ): string {
    const [sx, sy] = HtcSketchIso.project(cx, cy, cz, ox, oy);
    const radius = HtcSketchIso.round(r);
    return `M${sx - radius} ${sy} L${sx + radius} ${sy}`;
  }

  static visibleBox(
    w: number,
    d: number,
    h: number,
    ox: number,
    oy: number,
    z0 = 0,
    x0 = 0,
    y0 = 0,
  ): { top: string; left: string; right: string; outline: string[] } {
    const z1 = z0 + h;
    const x1 = x0 + w;
    const y1 = y0 + d;
    return {
      top: HtcSketchIso.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], ox, oy),
      left: HtcSketchIso.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], ox, oy),
      right: HtcSketchIso.face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], ox, oy),
      outline: [
        HtcSketchIso.line(x1, y0, z0, x1, y1, z0, ox, oy),
        HtcSketchIso.line(x1, y1, z0, x0, y1, z0, ox, oy),
        HtcSketchIso.line(x1, y0, z0, x1, y0, z1, ox, oy),
        HtcSketchIso.line(x1, y1, z0, x1, y1, z1, ox, oy),
        HtcSketchIso.line(x0, y1, z0, x0, y1, z1, ox, oy),
        HtcSketchIso.line(x0, y0, z1, x1, y0, z1, ox, oy),
        HtcSketchIso.line(x1, y0, z1, x1, y1, z1, ox, oy),
        HtcSketchIso.line(x1, y1, z1, x0, y1, z1, ox, oy),
        HtcSketchIso.line(x0, y1, z1, x0, y0, z1, ox, oy),
      ],
    };
  }

  static wireBox(
    w: number,
    d: number,
    h: number,
    ox: number,
    oy: number,
    z0 = 0,
  ): string[] {
    const z1 = z0 + h;
    return [
      ...HtcSketchIso.visibleBox(w, d, h, ox, oy, z0).outline,
      HtcSketchIso.line(0, 0, z0, w, 0, z0, ox, oy),
      HtcSketchIso.line(0, 0, z0, 0, d, z0, ox, oy),
      HtcSketchIso.line(0, 0, z0, 0, 0, z1, ox, oy),
    ];
  }

  static corrugatedCylinderX(
    x0: number,
    x1: number,
    cy: number,
    cz: number,
    r: number,
    waves: number,
    ox: number,
    oy: number,
  ): string[] {
    const top: Array<readonly [number, number, number]> = [];
    const bot: Array<readonly [number, number, number]> = [];
    const steps = waves * 8;
    for (let i = 0; i <= steps; i += 1) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const bump = 2.4 * Math.sin((i / steps) * waves * Math.PI * 2);
      top.push([x, cy, cz + r + bump]);
      bot.push([x, cy, cz - r - bump]);
    }
    return [
      HtcSketchIso.ringYZ(x0, cy, cz, r, ox, oy),
      HtcSketchIso.ringYZ(x1, cy, cz, r, ox, oy),
      HtcSketchIso.polyline(top, ox, oy),
      HtcSketchIso.polyline(bot, ox, oy),
    ];
  }

  static paint(paths: string[], color?: string): HtcGeometrySketchStroke[] {
    return paths.map((d) => (color ? { d, color } : { d }));
  }

  static paintFace(d: string, color: string): HtcGeometrySketchStroke {
    return { d, color, fill: color };
  }

  static ringYZ(x: number, cy: number, cz: number, r: number, ox: number, oy: number): string {
    return HtcSketchIso.sampledEllipse((t) => [x, cy + r * Math.cos(t), cz + r * Math.sin(t)], ox, oy);
  }

  static horizCylinderX(
    x0: number,
    x1: number,
    cy: number,
    cz: number,
    r: number,
    ox: number,
    oy: number,
  ): string[] {
    return [
      HtcSketchIso.ringYZ(x0, cy, cz, r, ox, oy),
      HtcSketchIso.ringYZ(x1, cy, cz, r, ox, oy),
      HtcSketchIso.line(x0, cy, cz + r, x1, cy, cz + r, ox, oy),
      HtcSketchIso.line(x0, cy, cz - r, x1, cy, cz - r, ox, oy),
    ];
  }

  static vertCylinder(
    cx: number,
    cy: number,
    z0: number,
    z1: number,
    r: number,
    ox: number,
    oy: number,
  ): string[] {
    const [tx, ty] = HtcSketchIso.project(cx, cy, z1, ox, oy);
    const [bx, by] = HtcSketchIso.project(cx, cy, z0, ox, oy);
    const rx = HtcSketchIso.round(r * HtcSketchIso.COS30 * HtcSketchIso.ROOT2);
    return [
      HtcSketchIso.horizEllipse(cx, cy, z1, r, ox, oy),
      HtcSketchIso.horizEllipse(cx, cy, z0, r, ox, oy),
      `M${tx - rx} ${ty} L${bx - rx} ${by}`,
      `M${tx + rx} ${ty} L${bx + rx} ${by}`,
    ];
  }

  static helix(
    cx: number,
    cy: number,
    z0: number,
    radius: number,
    pitch: number,
    turns: number,
    ox: number,
    oy: number,
  ): string {
    const steps = Math.max(24, Math.round(turns * 28));
    const points: Array<readonly [number, number, number]> = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = (i / steps) * turns * Math.PI * 2;
      points.push([cx + radius * Math.cos(t), cy + radius * Math.sin(t), z0 + (pitch * t) / (Math.PI * 2)]);
    }
    return HtcSketchIso.polyline(points, ox, oy);
  }

  static cone(cx: number, cy: number, z0: number, z1: number, r: number, ox: number, oy: number): string[] {
    const apex = HtcSketchIso.project(cx, cy, z1, ox, oy);
    const samples: Array<[number, number]> = [];
    for (let i = 0; i < 36; i += 1) {
      const t = (i / 36) * Math.PI * 2;
      samples.push(HtcSketchIso.project(cx + r * Math.cos(t), cy + r * Math.sin(t), z0, ox, oy));
    }
    const left = samples.reduce((best, point) => (point[0] < best[0] ? point : best));
    const right = samples.reduce((best, point) => (point[0] > best[0] ? point : best));
    return [
      HtcSketchIso.horizEllipse(cx, cy, z0, r, ox, oy),
      `M${apex[0]} ${apex[1]} L${left[0]} ${left[1]}`,
      `M${apex[0]} ${apex[1]} L${right[0]} ${right[1]}`,
    ];
  }

  private static sampledEllipse(
    pointAt: (t: number) => readonly [number, number, number],
    ox: number,
    oy: number,
  ): string {
    const points: Array<readonly [number, number, number]> = [];
    for (let i = 0; i < 36; i += 1) points.push(pointAt((i / 36) * Math.PI * 2));
    return HtcSketchIso.polyline(points, ox, oy, true);
  }

  private static round(value: number): number {
    return Math.round(value * 10) / 10;
  }
}
