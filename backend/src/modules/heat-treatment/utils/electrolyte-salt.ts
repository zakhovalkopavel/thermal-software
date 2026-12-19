import { ElectrolyteStoichiometry } from '../types/electrolyte-stoichiometry.type';

/**
 * Charge-type parsing and ionic strength for one strong electrolyte.
 * Charge type is the Zemaitis heading string (`1-1`, `2-1`, …).
 */
export class ElectrolyteSalt {
  static fromChargeType(chargeType: string): ElectrolyteStoichiometry | undefined {
    const match = /^(\d+)\s*-\s*(\d+)$/.exec(chargeType.trim());
    if (!match) return undefined;
    const zPlus = Number(match[1]);
    const zMinus = Number(match[2]);
    if (!(zPlus > 0) || !(zMinus > 0)) return undefined;
    const g = ElectrolyteSalt.gcd(zPlus, zMinus);
    return {
      zPlus,
      zMinus,
      nuPlus: zMinus / g,
      nuMinus: zPlus / g,
    };
  }

  /** I = ½ Σ mᵢ zᵢ² for one salt at molality m. */
  static ionicStrength(molality: number, stoich: ElectrolyteStoichiometry): number {
    return (
      0.5
      * molality
      * (stoich.nuPlus * stoich.zPlus ** 2 + stoich.nuMinus * stoich.zMinus ** 2)
    );
  }

  static ionProduct(stoich: ElectrolyteStoichiometry): number {
    return stoich.zPlus * stoich.zMinus;
  }

  static nu(stoich: ElectrolyteStoichiometry): number {
    return stoich.nuPlus + stoich.nuMinus;
  }

  private static gcd(a: number, b: number): number {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x === 0 ? 1 : x;
  }
}
