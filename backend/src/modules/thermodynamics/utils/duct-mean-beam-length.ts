import { GAS_RADIATION_HTC } from '../constants/gas-radiation-htc.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { ChannelGeometryHelper } from './channel-geometry';

/**
 * Mean beam length of an internal-flow duct used as the gas enclosure.
 * Infinite-duct fallback: L = 3.6 A / P. Finite length uses V = A·L and S = P·L + 2A.
 */
export class DuctMeanBeamLength {
  static of(geometry: FlowGeometry, dims: GeometryDimsDto): number {
    const area = ChannelGeometryHelper.area(geometry, dims);
    const perimeter = ChannelGeometryHelper.perimeter(geometry, dims);
    if (!(area > 0) || !(perimeter > 0)) return 0;
    const length = dims.L;
    if (length !== undefined && length > 0) {
      const volume = area * length;
      const surface = perimeter * length + 2 * area;
      return surface > 0 ? GAS_RADIATION_HTC.hottelVolumeAreaFactor * volume / surface : 0;
    }
    return GAS_RADIATION_HTC.hottelVolumeAreaFactor * area / perimeter;
  }
}
