import { CHURCHILL_DUCT as C } from '../constants/churchill-duct.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { WallCondition } from '../enums/wall-condition.enum';
import { ChannelGeometryHelper } from './channel-geometry';
import { ChurchillPipeFriction } from './churchill-pipe-friction';

/** Churchill all-regime duct Nu. Stateless. */
export class ChurchillDuctNusselt {
  static nusselt(
    geometry: FlowGeometry,
    re: number,
    pr: number,
    dims: GeometryDimsDto,
    wall: WallCondition | undefined,
  ): number {
    if (!(re > 0) || !(pr > 0)) {
      throw new Error('churchill_duct_all_regime needs Re and Pr.');
    }
    const diameter = ChannelGeometryHelper.characteristicLength(geometry, dims);
    const fFanning = ChurchillPipeFriction.darcy(re, dims.e ?? 0, diameter) / 4;
    const uniformQ = wall === WallCondition.UniformQ;
    const nuInf = uniformQ ? C.nuH : C.nuT;
    const nu0 = uniformQ ? C.nu0H : C.nu0T;
    const nuTurb = nu0 + C.turbPrefactor * Math.sqrt(fFanning / 2) * re * pr
      / Math.pow(1 + Math.pow(pr, C.prExp), C.prDenomExp);
    const blend = Math.exp((C.reCrit - re) / C.blendScale);
    const brace = blend / Math.pow(nuInf, C.innerExp) + 1 / Math.pow(nuTurb, C.innerExp);
    return Math.pow(Math.pow(nuInf, C.blendExp) + Math.pow(brace, C.braceExp), 1 / C.blendExp);
  }
}
