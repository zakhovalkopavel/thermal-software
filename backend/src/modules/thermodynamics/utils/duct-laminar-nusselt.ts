import { ANNULUS_LAMINAR_NU } from '../data/annulus-laminar-nu.data';
import { ISOSCELES_TRIANGLE_NU } from '../data/isosceles-triangle-nu.data';
import { DUCT_LAMINAR } from '../constants/duct-laminar.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { HeatedWall } from '../enums/heated-wall.enum';
import { WallCondition } from '../enums/wall-condition.enum';
import type { LaminarNuResult } from '../types/laminar-nu-result.type';

/** Fully developed laminar duct Nu. Stateless. */
export class DuctLaminarNusselt {
  static evaluate(
    geometry: FlowGeometry,
    dims: GeometryDimsDto,
    wallCondition: WallCondition | undefined,
    heatedWall: HeatedWall | undefined,
  ): LaminarNuResult {
    const wall = wallCondition ?? WallCondition.UniformT;
    switch (geometry) {
      case FlowGeometry.DUCT_SQUARE:
        return { Nu: DuctLaminarNusselt.rectangle(1, wall) };
      case FlowGeometry.DUCT_RECTANGULAR:
        return { Nu: DuctLaminarNusselt.rectangle(DuctLaminarNusselt.aspect(dims), wall) };
      case FlowGeometry.PARALLEL_PLATES:
        return DuctLaminarNusselt.plates(wall, heatedWall);
      case FlowGeometry.PIPE_ANNULUS:
        return DuctLaminarNusselt.annulus(dims, wall, heatedWall);
      case FlowGeometry.DUCT_TRIANGULAR:
        return { Nu: DuctLaminarNusselt.triangle(dims.angle_deg, wall) };
      case FlowGeometry.DUCT_TRIANGULAR_SCALENE:
        throw new Error('DUCT_TRIANGULAR_SCALENE laminar Auto is refused: the handbook prints no Nu.');
      case FlowGeometry.DUCT_ELLIPTICAL:
      case FlowGeometry.DUCT_TRAPEZOIDAL:
        throw new Error(`${geometry} laminar Auto is refused: Nu is a figure only.`);
      default:
        throw new Error(`${geometry} has no fully developed laminar duct Nu.`);
    }
  }

  private static rectangle(aspect: number, wall: WallCondition): number {
    const a = aspect > 1 ? 1 / aspect : aspect;
    const poly = wall === WallCondition.UniformQ
      ? DUCT_LAMINAR.rectangleNuH1Poly
      : DUCT_LAMINAR.rectangleNuTPoly;
    const lead = wall === WallCondition.UniformQ
      ? DUCT_LAMINAR.rectangleNuH1
      : DUCT_LAMINAR.rectangleNuT;
    return lead * DuctLaminarNusselt.horner(poly, a);
  }

  private static plates(wall: WallCondition, heatedWall: HeatedWall | undefined): LaminarNuResult {
    const one = heatedWall === HeatedWall.One;
    if (wall === WallCondition.UniformQ) {
      return { Nu: one ? DUCT_LAMINAR.platesOneNuH : DUCT_LAMINAR.platesBothNuH };
    }
    return { Nu: one ? DUCT_LAMINAR.platesOneNuT : DUCT_LAMINAR.platesBothNuT };
  }

  private static annulus(
    dims: GeometryDimsDto,
    wall: WallCondition,
    heatedWall: HeatedWall | undefined,
  ): LaminarNuResult {
    const inner = dims.a ?? 0;
    const outer = dims.b ?? 0;
    if (!(inner > 0) || !(outer > inner)) {
      throw new Error('Annulus laminar Nu needs inner diameter a and outer diameter b > a.');
    }
    const rStar = inner / outer;
    const useOuter = heatedWall === HeatedWall.Outer;
    const Nu = DuctLaminarNusselt.annulusNu(rStar, wall, useOuter);
    const warning = heatedWall === undefined ? DUCT_LAMINAR.annulusDefaultWallNote : undefined;
    return { Nu, warning };
  }

  private static triangle(angleDeg: number | undefined, wall: WallCondition): number {
    const apex = angleDeg ?? DUCT_LAMINAR.equilateralApexDeg;
    if (apex === DUCT_LAMINAR.equilateralApexDeg) {
      return wall === WallCondition.UniformQ
        ? DUCT_LAMINAR.equilateralNuH1
        : DUCT_LAMINAR.equilateralNuT;
    }
    return DuctLaminarNusselt.interpolate(
      ISOSCELES_TRIANGLE_NU.map((row) => ({
        x: row.apexDeg,
        y: wall === WallCondition.UniformQ ? row.nuH1 : row.nuT,
      })),
      apex,
    );
  }

  private static annulusNu(rStar: number, wall: WallCondition, outer: boolean): number {
    const rows = ANNULUS_LAMINAR_NU.flatMap((row) => {
      const y = wall === WallCondition.UniformQ
        ? (outer ? row.outerQ : row.innerQ)
        : (outer ? row.outerT : row.innerT);
      return y === undefined ? [] : [{ x: row.rStar, y }];
    });
    return DuctLaminarNusselt.interpolate(rows, rStar);
  }

  private static aspect(dims: GeometryDimsDto): number {
    const a = dims.a ?? 0;
    const b = dims.b ?? 0;
    if (!(a > 0) || !(b > 0)) {
      throw new Error('Rectangular duct laminar Nu needs sides a and b.');
    }
    return Math.min(a, b) / Math.max(a, b);
  }

  private static horner(coeffs: readonly number[], x: number): number {
    return [...coeffs].reverse().reduce((acc, c) => acc * x + c, 0);
  }

  private static interpolate(rows: ReadonlyArray<{ x: number; y: number }>, x: number): number {
    if (x <= rows[0].x) return rows[0].y;
    const last = rows[rows.length - 1];
    if (x >= last.x) return last.y;
    for (let i = 1; i < rows.length; i += 1) {
      const right = rows[i];
      const left = rows[i - 1];
      if (x <= right.x) {
        const t = (x - left.x) / (right.x - left.x);
        return left.y + t * (right.y - left.y);
      }
    }
    return last.y;
  }
}
