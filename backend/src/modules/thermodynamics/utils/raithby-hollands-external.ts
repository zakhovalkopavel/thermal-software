import { RAITHBY_CYLINDER_CT } from '../data/raithby-cylinder-ct.data';
import { RAITHBY_HOLLANDS as C } from '../constants/raithby-hollands.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import type { PlateNuParts } from '../types/plate-nu-parts.type';

/** Raithby–Hollands external natural-convection Nu. Stateless. */
export class RaithbyHollandsExternal {
  static verticalPlate(ra: number, pr: number): number {
    const cl = RaithbyHollandsExternal.cl(pr);
    const ct = RaithbyHollandsExternal.plateCt(pr);
    return RaithbyHollandsExternal.blendPlate(ra, pr, cl, ct);
  }

  static hotUp(ra: number, pr: number): number {
    const cl = RaithbyHollandsExternal.cl(pr);
    const ct = RaithbyHollandsExternal.plateCtU(pr);
    const nuT = C.hotUpLead * cl * Math.pow(ra, 0.25);
    const nuL = C.hotUpCond / Math.log(1 + C.hotUpCond / nuT);
    const nuTurb = ct * Math.pow(ra, 1 / 3);
    return Math.pow(Math.pow(nuL, C.hotBlendM) + Math.pow(nuTurb, C.hotBlendM), 1 / C.hotBlendM);
  }

  static hotDown(ra: number, pr: number): number {
    const nuT = C.hotDownPrefactor * Math.pow(ra, 0.2)
      / Math.pow(1 + Math.pow(C.hotDownPr / pr, C.hotDownPrExp), C.hotDownOuterExp);
    return C.hotDownCond / Math.log(1 + C.hotDownCond / nuT);
  }

  static horizontalCylinder(ra: number, pr: number): number {
    const cl = RaithbyHollandsExternal.cl(pr);
    const ct = RaithbyHollandsExternal.cylinderCt(pr);
    const nuT = C.cylinderG * cl * Math.pow(ra, 0.25);
    const f = ra >= C.cylinderHighRa
      ? C.cylinderFHighRa
      : 1 - C.cylinderF / Math.pow(nuT, C.cylinderFExp);
    const nuL = 2 * f / Math.log(1 + 2 * f / nuT);
    const nuTurb = ct * Math.pow(ra, 1 / 3);
    return Math.pow(
      Math.pow(nuL, C.hotBlendM) + Math.pow(nuTurb, C.hotBlendM),
      1 / C.hotBlendM,
    );
  }

  static verticalCylinder(ra: number, pr: number, dims: GeometryDimsDto): number {
    const length = dims.b ?? 0;
    const diameter = 2 * (dims.a ?? 0);
    if (!(length > 0) || !(diameter > 0)) {
      throw new Error('raithby_hollands_vertical_cylinder needs height b and radius a.');
    }
    const parts = RaithbyHollandsExternal.plateParts(ra, pr);
    const zeta = C.verticalZeta * length / diameter / parts.nuT;
    const nuL = (zeta / Math.log(1 + zeta)) * parts.nuL;
    return Math.pow(
      Math.pow(nuL, C.plateBlendM) + Math.pow(parts.nuTurb, C.plateBlendM),
      1 / C.plateBlendM,
    );
  }

  private static blendPlate(ra: number, pr: number, cl: number, ct: number): number {
    const parts = RaithbyHollandsExternal.plateParts(ra, pr, cl, ct);
    return Math.pow(
      Math.pow(parts.nuL, C.plateBlendM) + Math.pow(parts.nuTurb, C.plateBlendM),
      1 / C.plateBlendM,
    );
  }

  private static plateParts(
    ra: number,
    pr: number,
    cl = RaithbyHollandsExternal.cl(pr),
    ct = RaithbyHollandsExternal.plateCt(pr),
  ): PlateNuParts {
    const nuT = cl * Math.pow(ra, 0.25);
    const nuL = C.conductionNu / Math.log(1 + C.conductionNu / nuT);
    const nuTurb = ct * Math.pow(ra, 1 / 3) / (1 + C.turbPrScale * pr / ra);
    return { nuT, nuL, nuTurb };
  }

  private static cl(pr: number): number {
    if (!(pr > 0)) throw new Error('Raithby–Hollands Nu needs Pr.');
    return C.clPrefactor / Math.pow(1 + Math.pow(C.clPr / pr, C.clExp), C.clOuter);
  }

  private static plateCt(pr: number): number {
    return C.plateCtPrefactor * Math.pow(pr, C.plateCtPr)
      / Math.pow(1 + C.plateCtDenom * Math.pow(pr, C.plateCtDenomPr), C.plateCtDenomExp);
  }

  private static plateCtU(pr: number): number {
    return C.plateCtU * (1 + C.plateCtUNum * pr) / (1 + C.plateCtUDen * pr);
  }

  private static cylinderCt(pr: number): number {
    const rows = RAITHBY_CYLINDER_CT;
    if (pr <= rows[0].pr) return rows[0].ct;
    const last = rows[rows.length - 1];
    if (pr >= last.pr) return last.ct;
    for (let i = 1; i < rows.length; i += 1) {
      if (pr <= rows[i].pr) {
        const t = (Math.log(pr) - Math.log(rows[i - 1].pr))
          / (Math.log(rows[i].pr) - Math.log(rows[i - 1].pr));
        return rows[i - 1].ct + t * (rows[i].ct - rows[i - 1].ct);
      }
    }
    return last.ct;
  }
}
