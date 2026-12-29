import { MIXED_CONVECTION } from '../constants/mixed-convection.constants';
import { OBJECT_FORM_FAMILY } from '../constants/object-form-family.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FlowRegime } from '../types/flow-regime.type';
import type { ObjectFormRemap } from '../types/object-form-remap.type';

type ObjectFormFamily = {
  natural: FlowGeometry;
  mixed?: FlowGeometry;
  forced: FlowGeometry;
};

/**
 * Maps an object form onto a natural, mixed, or forced calculation key.
 * Stateless — no DI.
 */
export class ObjectFormGeometry {
  static fromVelocity(dto: DimensionlessInputDto): DimensionlessInputDto {
    const remapped = ObjectFormGeometry.remap(
      dto.geometry,
      dto.dimensions as GeometryDimsDto | undefined,
      ObjectFormGeometry.velocityKey(dto),
    );
    if (remapped.geometry === dto.geometry && remapped.dimensions === dto.dimensions) return dto;
    return { ...dto, geometry: remapped.geometry, dimensions: remapped.dimensions };
  }

  static fromBuoyancy(
    dto: DimensionlessInputDto,
    Re: number,
    Gr: number,
  ): DimensionlessInputDto {
    if (dto.forceRegime) return dto;
    const family = ObjectFormGeometry.familyOf(dto.geometry);
    if (!family) return dto;
    const remapped = ObjectFormGeometry.remap(
      dto.geometry,
      dto.dimensions as GeometryDimsDto | undefined,
      ObjectFormGeometry.buoyancyKey(family, Re, Gr),
    );
    if (remapped.geometry === dto.geometry && remapped.dimensions === dto.dimensions) return dto;
    return { ...dto, geometry: remapped.geometry, dimensions: remapped.dimensions };
  }

  private static velocityKey(dto: DimensionlessInputDto): FlowGeometry | undefined {
    const family = ObjectFormGeometry.familyOf(dto.geometry);
    if (!family) return undefined;
    if (dto.forceRegime === FlowRegime.NATURAL) return family.natural;
    if (dto.forceRegime === FlowRegime.MIXED) return family.mixed ?? family.forced;
    if (
      dto.forceRegime === FlowRegime.LAMINAR
      || dto.forceRegime === FlowRegime.TURBULENT
      || dto.forceRegime === FlowRegime.TRANSITIONAL
    ) {
      return family.forced;
    }
    const w = dto.w_m_s ?? 0;
    if (!(w > 0)) return family.natural;
    if (family.mixed) return family.mixed;
    return family.forced;
  }

  private static buoyancyKey(family: ObjectFormFamily, Re: number, Gr: number): FlowGeometry {
    if (!(Re > 0)) return family.natural;
    if (!(Gr > 0)) return family.forced;
    const ratio = Gr / (Re * Re);
    if (ratio >= MIXED_CONVECTION.naturalMinGrOverReSquared) return family.natural;
    if (ratio <= MIXED_CONVECTION.forcedMaxGrOverReSquared) return family.forced;
    if (family.mixed) return family.mixed;
    return ratio >= 1 ? family.natural : family.forced;
  }

  private static remap(
    geometry: FlowGeometry,
    dimensions: GeometryDimsDto | undefined,
    next: FlowGeometry | undefined,
  ): ObjectFormRemap {
    if (!next) return { geometry, dimensions };
    const key = ObjectFormGeometry.forcedKey(geometry, next, dimensions);
    return {
      geometry: key,
      dimensions: ObjectFormGeometry.dimensionsFor(geometry, key, dimensions),
    };
  }

  private static forcedKey(
    origin: FlowGeometry,
    next: FlowGeometry,
    dimensions: GeometryDimsDto | undefined,
  ): FlowGeometry {
    if (
      origin === FlowGeometry.VERTICAL_CYLINDER
      && next === FlowGeometry.CYLINDER_CROSSFLOW
      && !(dimensions?.a)
    ) {
      return FlowGeometry.FLAT_PLATE;
    }
    return next;
  }

  private static dimensionsFor(
    origin: FlowGeometry,
    geometry: FlowGeometry,
    dimensions: GeometryDimsDto | undefined,
  ): GeometryDimsDto | undefined {
    if (!dimensions) return dimensions;
    if (geometry !== FlowGeometry.FLAT_PLATE) return dimensions;
    if (dimensions.c !== undefined) return dimensions;
    const streamwise = ObjectFormGeometry.plateStreamwiseLength(origin, dimensions);
    if (streamwise === undefined) return dimensions;
    return { ...dimensions, c: streamwise };
  }

  private static plateStreamwiseLength(
    origin: FlowGeometry,
    dimensions: GeometryDimsDto,
  ): number | undefined {
    if (
      origin === FlowGeometry.HORIZONTAL_PLATE_HOT_UP
      || origin === FlowGeometry.HORIZONTAL_PLATE_HOT_DOWN
    ) {
      return dimensions.a;
    }
    return dimensions.b ?? dimensions.a;
  }

  private static familyOf(geometry: FlowGeometry): ObjectFormFamily | undefined {
    const canonical = ObjectFormGeometry.canonical(geometry);
    return OBJECT_FORM_FAMILY[canonical as keyof typeof OBJECT_FORM_FAMILY];
  }

  private static canonical(geometry: FlowGeometry): FlowGeometry {
    if (geometry === FlowGeometry.MIXED_PLATE_VERTICAL) return FlowGeometry.VERTICAL_PLATE;
    if (geometry === FlowGeometry.SPHERE_FORCED) return FlowGeometry.SPHERE_NATURAL;
    if (geometry === FlowGeometry.CYLINDER_CROSSFLOW) return FlowGeometry.HORIZONTAL_CYLINDER;
    if (geometry === FlowGeometry.MIXED_PIPE_VERTICAL) return FlowGeometry.PIPE_CIRCULAR;
    return geometry;
  }
}
