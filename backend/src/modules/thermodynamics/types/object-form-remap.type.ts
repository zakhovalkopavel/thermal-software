import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';

/** Geometry key and dimensions after the object form is mapped onto a convection key. */
export type ObjectFormRemap = {
  geometry: FlowGeometry;
  dimensions?: GeometryDimsDto;
};
