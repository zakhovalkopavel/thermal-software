import { DUCT_LAMINAR_ENTRY as C } from '../constants/duct-laminar-entry.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { WallCondition } from '../enums/wall-condition.enum';
import { ChannelGeometryHelper } from './channel-geometry';

/** Developing laminar mean Nu. Stateless. */
export class DuctLaminarEntry {
  static nusselt(
    geometry: FlowGeometry,
    re: number,
    pr: number,
    dims: GeometryDimsDto,
    wall: WallCondition | undefined,
  ): number {
    const length = ChannelGeometryHelper.streamLength(geometry, dims);
    if (length === undefined || !(length > 0) || !(re > 0) || !(pr > 0)) {
      throw new Error('duct_laminar_entry needs streamwise length L, Re and Pr.');
    }
    const diameter = ChannelGeometryHelper.characteristicLength(geometry, dims);
    const xStar = (length / diameter) / (re * pr);
    if (geometry === FlowGeometry.PIPE_CIRCULAR) return DuctLaminarEntry.circular(xStar);
    if (geometry === FlowGeometry.PARALLEL_PLATES) {
      return wall === WallCondition.UniformQ
        ? DuctLaminarEntry.platesH(xStar)
        : DuctLaminarEntry.platesT(xStar);
    }
    throw new Error('duct_laminar_entry is printed for a circular pipe and parallel plates.');
  }

  private static circular(xStar: number): number {
    if (xStar <= C.circularSplit) {
      return C.circularLead * Math.pow(xStar, C.graetzExp) - 1;
    }
    return C.circularLimit + C.circularTail / xStar;
  }

  private static platesT(xStar: number): number {
    if (xStar <= C.platesTSplit1) return C.platesTLead * Math.pow(xStar, C.graetzExp);
    if (xStar <= C.platesTSplit2) {
      return C.platesTLead * Math.pow(xStar, C.graetzExp) + C.platesTMidAdd;
    }
    return C.platesTLimit + C.platesTTail / xStar;
  }

  private static platesH(xStar: number): number {
    if (xStar <= C.platesHSplit1) return C.platesHLead * Math.pow(xStar, C.graetzExp);
    if (xStar < C.platesHSplit2) {
      return C.platesHLead * Math.pow(xStar, C.graetzExp) + C.platesHMidAdd;
    }
    return C.platesHLimit + C.platesHTail / xStar;
  }
}
