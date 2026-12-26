import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { VDI_G10_JET as G10 } from '../constants/vdi-g10-jet.constants';

/**
 * VDI 2010 G10 impinging-jet Nusselt numbers, printed p. 746 (6) and (8).
 * Reads `d_jet`. Stateless.
 */
export class VdiG10Jet {
  static single(re: number, pr: number, dims: GeometryDimsDto): number {
    const diameter = VdiG10Jet.nozzleDiameter(dims);
    if (!(dims.H !== undefined && dims.H > 0) || !(dims.r !== undefined && dims.r > 0)) {
      throw new Error('Single impinging jet requires d_jet, H, and r.');
    }
    const rStar = dims.r / diameter;
    const hStar = dims.H / diameter;
    const geometric = (1 - G10.SINGLE_STANDOFF_OFFSET / rStar)
      / (rStar + G10.SINGLE_HEIGHT_COEFF * (hStar - G10.SINGLE_HEIGHT_REF));
    return geometric * VdiG10Jet.fRe(re) * (pr ** G10.PRANDTL_EXPONENT);
  }

  static array(re: number, pr: number, dims: GeometryDimsDto): number {
    const diameter = VdiG10Jet.nozzleDiameter(dims);
    if (!(dims.H !== undefined && dims.H > 0) || !(dims.f_jet !== undefined && dims.f_jet > 0)) {
      throw new Error('Impinging jet array requires d_jet, H, and f_jet.');
    }
    const dStar = Math.sqrt(dims.f_jet);
    const hStar = dims.H / diameter;
    const g = (dStar * (1 - G10.ARRAY_DSTAR_COEFF * dStar))
      / (1 + G10.ARRAY_HEIGHT_COEFF * (hStar - G10.ARRAY_HEIGHT_REF) * dStar)
      * ((1 + ((G10.ARRAY_INNER_NUMERATOR * hStar * dStar) / G10.ARRAY_INNER_DENOM)
        ** G10.ARRAY_INNER_EXPONENT) ** G10.ARRAY_OUTER_EXPONENT);
    return g * (re ** G10.ARRAY_RE_EXPONENT) * (pr ** G10.PRANDTL_EXPONENT);
  }

  private static nozzleDiameter(dims: GeometryDimsDto): number {
    if (!(dims.d_jet !== undefined && dims.d_jet > 0)) {
      throw new Error('Impinging jets require d_jet.');
    }
    return dims.d_jet;
  }

  private static fRe(re: number): number {
    return G10.F_RE_PREFACTOR * ((re * (1 + G10.F_RE_INNER * (re ** G10.F_RE_INNER_EXPONENT)))
      ** G10.F_RE_EXPONENT);
  }
}
