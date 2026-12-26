/**
 * Raithby–Hollands characteristic lengths, Incropera 2011 (9.60) and (9.63).
 * Stateless.
 */
export class RaithbyCharacteristicLength {
  /** Concentric cylinders, eq. (9.60). Radii in metres. */
  static cylinders(innerRadius_m: number, outerRadius_m: number): number {
    if (!(innerRadius_m > 0) || !(outerRadius_m > innerRadius_m)) {
      throw new Error('Concentric cylinders require 0 < a < b.');
    }
    const logTerm = Math.log(outerRadius_m / innerRadius_m);
    const denom = (innerRadius_m ** (-3 / 5) + outerRadius_m ** (-3 / 5)) ** (5 / 3);
    return (2 * (logTerm ** (4 / 3))) / denom;
  }

  /**
   * h = k_eff / length, referred to the inner cylinder surface.
   * From q' = 2π·k_eff·ΔT / ln(r_o/r_i) = h·2π·r_i·ΔT.
   */
  static cylinderInnerSurfaceLength(innerRadius_m: number, outerRadius_m: number): number {
    RaithbyCharacteristicLength.cylinders(innerRadius_m, outerRadius_m);
    return innerRadius_m * Math.log(outerRadius_m / innerRadius_m);
  }

  /**
   * h = k_eff / length, referred to the inner sphere surface.
   * From Q = 4π·k_eff·ΔT / (1/r_i − 1/r_o) = h·4π·r_i²·ΔT.
   */
  static sphereInnerSurfaceLength(innerRadius_m: number, outerRadius_m: number): number {
    RaithbyCharacteristicLength.spheres(innerRadius_m, outerRadius_m);
    return innerRadius_m * (outerRadius_m - innerRadius_m) / outerRadius_m;
  }

  /** Concentric spheres, eq. (9.63). Radii in metres. */
  static spheres(innerRadius_m: number, outerRadius_m: number): number {
    if (!(innerRadius_m > 0) || !(outerRadius_m > innerRadius_m)) {
      throw new Error('Concentric spheres require 0 < a < b.');
    }
    const numer = ((1 / innerRadius_m) - (1 / outerRadius_m)) ** (4 / 3);
    const denom = (2 ** (1 / 3)) * ((innerRadius_m ** (-7 / 5) + outerRadius_m ** (-7 / 5)) ** (5 / 3));
    return numer / denom;
  }
}
