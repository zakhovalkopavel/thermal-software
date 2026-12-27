import { MANLAPAZ_CHURCHILL as C } from '../constants/manlapaz-churchill.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { WallCondition } from '../enums/wall-condition.enum';

/** Laminar coil Nu. Dean number De = Re √(a/R) with a/R = D/D_c. Stateless. */
export class ManlapazChurchill {
  static nusselt(
    re: number,
    pr: number,
    dims: GeometryDimsDto,
    wall: WallCondition | undefined,
  ): number {
    const tube = dims.D ?? 0;
    const coil = dims.D_c ?? 0;
    if (!(tube > 0) || !(coil > 0) || !(pr > 0) || !(re > 0)) {
      throw new Error('manlapaz_churchill needs D, D_c, Re and Pr.');
    }
    const de = re * Math.sqrt(tube / coil);
    if (wall === WallCondition.UniformQ) {
      const x3 = Math.pow(1 + C.x3DePr / (de * de * pr), 2);
      const x4 = 1 + C.x4Pr / pr;
      return Math.pow(
        Math.pow(C.nuH0 + C.nuHInner / x3, C.cube) + C.nuHDean * Math.pow(de / x4, C.deanExp),
        1 / C.cube,
      );
    }
    const x1 = Math.pow(1 + C.x1DePr / (de * de * pr), C.cube);
    const x2 = 1 + C.x2Pr / pr;
    return Math.pow(
      Math.pow(C.nuT0 + C.nuTInner / x1, C.cube) + C.nuTDean * Math.pow(de / x2, C.deanExp),
      1 / C.cube,
    );
  }
}
