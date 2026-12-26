import { FlowGeometry } from '../enums/flow-geometry.enum';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';

/**
 * Tube-bank maximum velocity from Incropera 2011 eqs. (7.60)–(7.61).
 * Tube diameter is `dims.a`. Stateless.
 */
export class TubeBankFlow {
  static isTubeBank(geometry: FlowGeometry): boolean {
    return geometry === FlowGeometry.TUBE_BANK_INLINE
      || geometry === FlowGeometry.TUBE_BANK_STAGGERED;
  }

  /**
   * V_max / V. Throws when pitch or diameter cannot form a positive gap.
   */
  static maxVelocityFactor(geometry: FlowGeometry, dims: GeometryDimsDto): number {
    const diameter = dims.a;
    const transverse = dims.S_T;
    const longitudinal = dims.S_L;
    if (!(diameter !== undefined && diameter > 0)
      || !(transverse !== undefined && transverse > diameter)
      || !(longitudinal !== undefined && longitudinal > 0)) {
      throw new Error('Tube bank requires a, S_T > a, and S_L.');
    }
    const inlineFactor = transverse / (transverse - diameter);
    if (geometry === FlowGeometry.TUBE_BANK_INLINE) return inlineFactor;
    const diagonal = Math.sqrt(longitudinal * longitudinal + (transverse / 2) ** 2);
    if (!(diagonal > diameter)) {
      throw new Error('Staggered tube bank diagonal pitch must exceed the tube diameter.');
    }
    if (diagonal < (transverse + diameter) / 2) {
      return transverse / (2 * (diagonal - diameter));
    }
    return inlineFactor;
  }
}
