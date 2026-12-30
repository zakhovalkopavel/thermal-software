import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';

/**
 * Kobasko part radius R [m] from an explicit value or from a cylinder / sphere.
 * Geometry `a` is the cylinder or sphere radius.
 */
export class KobaskoPartRadius {
  static of(
    geometry: FlowGeometry | undefined,
    dimensions: GeometryDimsDto | undefined,
    explicitRadius_m?: number,
  ): number | undefined {
    if (explicitRadius_m !== undefined && explicitRadius_m > 0) return explicitRadius_m;
    if (!geometry || !dimensions?.a || !(dimensions.a > 0)) return undefined;
    if (KobaskoPartRadius.usesRadiusA(geometry)) return dimensions.a;
    return undefined;
  }

  private static usesRadiusA(geometry: FlowGeometry): boolean {
    return geometry === FlowGeometry.HORIZONTAL_CYLINDER
      || geometry === FlowGeometry.VERTICAL_CYLINDER
      || geometry === FlowGeometry.CYLINDER_CROSSFLOW
      || geometry === FlowGeometry.SPHERE_NATURAL
      || geometry === FlowGeometry.SPHERE_FORCED
      || geometry === FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER
      || geometry === FlowGeometry.FILM_BOILING_SPHERE;
  }
}
