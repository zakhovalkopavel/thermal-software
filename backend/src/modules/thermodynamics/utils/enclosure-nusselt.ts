import { ENCLOSURE_NUSSELT as C } from '../constants/enclosure-nusselt.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';

/** Enclosure Nu from RohsenowHartnettCho1998 chapter 4. Stateless. */
export class EnclosureNusselt {
  static hollandsPrandtl(ra: number, pr: number): number {
    if (!(pr > 0)) throw new Error('hollands_prandtl needs Pr.');
    const k1 = C.k1Prefactor / (1 + C.k1A / pr + C.k1B / (pr * pr));
    const k2 = C.k2Prefactor * Math.exp(C.k2Exp * Math.pow(pr, -0.5));
    const rise = Math.max(0, 1 - C.rayleighCrit / ra);
    const ratio = Math.pow(ra, 1 / 3) / k2;
    const mid = Math.max(0, k1 + C.hollandsMidCoeff * Math.pow(ratio, 1 - Math.log(ratio)));
    const high = Math.max(0, Math.pow(ra / C.turbDenom, 1 / 3) - 1);
    return 1 + rise * mid + high;
  }

  static verticalGases(ra: number, pr: number, dims: GeometryDimsDto): number {
    if (!(pr > 0) || !(pr < C.prLiquidMin)) {
      throw new Error('vertical_cavity_gases needs Pr < 4.');
    }
    const aspect = EnclosureNusselt.aspect(dims);
    if (aspect >= C.aspectWide) {
      return Math.pow(
        1 + Math.pow(
          C.gasWidePrefactor * Math.pow(ra, 1 / 3)
            / (1 + Math.pow(C.gasWideInner / ra, C.gasWideRaExp)),
          C.gasWideInnerExp,
        ),
        C.gasWideOuter,
      );
    }
    if (!(aspect > C.aspectElSherbiny)) {
      throw new Error('vertical_cavity_gases ElSherbiny form needs H/L > 5.');
    }
    const nuCt = Math.pow(
      1 + Math.pow(
        C.gasCtPrefactor * Math.pow(ra, C.gasCtRa) / (1 + Math.pow(C.gasCtInner / ra, C.gasCtExp)),
        3,
      ),
      C.gasCtOuter,
    );
    const nuL = C.gasLaminarPrefactor * Math.pow(ra * (1 / aspect), C.gasLaminarExp);
    const nuT = C.gasTurbPrefactor * Math.pow(ra, 1 / 3);
    return Math.max(nuCt, nuL, nuT);
  }

  static verticalLiquids(ra: number, pr: number, dims: GeometryDimsDto): number {
    if (!(pr >= C.prLiquidMin)) throw new Error('vertical_cavity_liquids needs Pr ≥ 4.');
    const aspect = EnclosureNusselt.aspect(dims);
    if (ra * Math.pow(aspect, 3) < C.liquidSwitch) {
      const gapOverHeight = 1 / aspect;
      return Math.max(
        C.liquidCond,
        C.liquidA * Math.pow(pr, C.liquidPr) * Math.pow(gapOverHeight, C.liquidGapExp) * Math.pow(ra, C.liquidRaA),
        C.liquidB * Math.pow(pr, C.liquidPr) * Math.pow(gapOverHeight, 0.1) * Math.pow(ra, C.liquidRaB),
      );
    }
    return C.liquidHigh * Math.pow(ra, 1 / 3);
  }

  static inclined(ra: number, pr: number, dims: GeometryDimsDto): number {
    const theta = dims.angle_deg;
    if (theta === undefined) throw new Error('inclined_cavity needs angle_deg from horizontal.');
    if (pr >= C.prLiquidMin) return EnclosureNusselt.inclinedLiquids(ra, pr, dims, theta);
    return EnclosureNusselt.inclinedGases(ra, pr, dims, theta);
  }

  private static inclinedLiquids(
    ra: number,
    pr: number,
    dims: GeometryDimsDto,
    theta: number,
  ): number {
    const nuV = EnclosureNusselt.verticalLiquids(ra, pr, dims);
    if (theta > 90) return 1 + (nuV - 1) * Math.sin(theta * Math.PI / 180);
    if (EnclosureNusselt.aspect(dims) < 6) {
      throw new Error('inclined_cavity liquids heated from below need H/L ≥ 6 for (4.106).');
    }
    const rad = theta * Math.PI / 180;
    const nuH = EnclosureNusselt.hollandsPrandtl(ra * Math.cos(rad), pr);
    const nuVert = EnclosureNusselt.verticalLiquids(ra * Math.sin(rad), pr, dims);
    return Math.max(nuH, nuVert);
  }

  private static inclinedGases(
    ra: number,
    pr: number,
    dims: GeometryDimsDto,
    theta: number,
  ): number {
    if (!(EnclosureNusselt.aspect(dims) > C.aspectElSherbiny)) {
      throw new Error('inclined_cavity gases need H/L > 5.');
    }
    if (theta <= 60) {
      const scale = Math.cos(theta * Math.PI / 180);
      const raCos = ra * scale;
      const first = Math.max(0, 1 - C.rayleighCrit / raCos);
      const second = Math.max(
        0,
        1 - C.rayleighCrit
          * Math.pow(Math.sin(C.inclinedCritScale * theta * Math.PI / 180), C.inclinedSinExp)
          / raCos,
      );
      const turb = Math.max(0, Math.pow(raCos / C.inclinedTurb, 1 / 3) - 1);
      return 1 + C.inclinedGasLead * first * second + turb;
    }
    const nu60 = EnclosureNusselt.gas60(ra, dims);
    if (theta === 60) return nu60;
    const nu90 = EnclosureNusselt.verticalGases(ra, pr, dims);
    if (theta <= 90) {
      return ((90 - theta) / 30) * nu60 + ((theta - 60) / 30) * nu90;
    }
    return 1 + (nu90 - 1) * Math.sin(theta * Math.PI / 180);
  }

  private static gas60(ra: number, dims: GeometryDimsDto): number {
    const g = C.gas60G0 / (1 + Math.pow(ra / C.gas60GRa, C.gas60GExp));
    const nu60 = Math.pow(1 + Math.pow(C.gas60Prefactor * Math.pow(ra, C.gas60Ra) / (1 + g), 7), 1 / 7);
    const aspect = EnclosureNusselt.aspect(dims);
    const nuT = (C.gas60T0 + C.gas60T1 / aspect) * Math.pow(ra, C.gas60TRa);
    return Math.max(nu60, nuT);
  }

  private static aspect(dims: GeometryDimsDto): number {
    const gap = dims.a ?? 0;
    const height = dims.b ?? 0;
    if (!(gap > 0) || !(height > 0)) throw new Error('Cavity Nu needs gap a and height b.');
    return height / gap;
  }
}
