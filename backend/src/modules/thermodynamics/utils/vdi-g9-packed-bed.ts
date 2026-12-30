import { FlowGeometry } from '../enums/flow-geometry.enum';
import { VDI_G9_PACKED_BED as G9 } from '../constants/vdi-g9-packed-bed.constants';

/**
 * VDI 2010 G9 packed-bed particle Nusselt number, printed pp. 743–744 (1)–(14).
 * Stateless.
 */
export class VdiG9PackedBed {
  static nusselt(
    reSuperficial: number,
    pr: number,
    voidFraction: number | undefined,
    geometry: FlowGeometry,
  ): number {
    if (voidFraction === undefined || !(voidFraction > 0) || !(voidFraction < 1)) {
      throw new Error('VDI G9 requires bed void fraction epsilon.');
    }
    const rePsi = reSuperficial / voidFraction;
    const nuLam = G9.LAMINAR_PREFACTOR * Math.sqrt(rePsi) * (pr ** (1 / 3));
    const nuTurb = (G9.TURBULENT_PREFACTOR * (rePsi ** G9.TURBULENT_RE_EXPONENT) * pr)
      / (1 + G9.TURBULENT_DENOM_PREFACTOR * (rePsi ** G9.TURBULENT_DENOM_RE_EXPONENT)
        * (pr ** (2 / 3) - 1));
    const nuSphere = G9.CONDUCTION_LIMIT + Math.sqrt(nuLam * nuLam + nuTurb * nuTurb);
    return VdiG9PackedBed.formFactor(voidFraction, geometry) * nuSphere;
  }

  private static formFactor(voidFraction: number, geometry: FlowGeometry): number {
    if (geometry === FlowGeometry.PACKED_BED_CYLINDER) return G9.CYLINDER_FORM_FACTOR;
    return 1 + G9.SPHERE_FORM_PREFACTOR * (1 - voidFraction);
  }
}
