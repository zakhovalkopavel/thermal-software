import { ZEMAITIS_ACTIVITY } from '../constants/zemaitis-activity.constants';
import { ChenTauCoefficients } from '../types/chen-tau-coefficients.type';
import { ElectrolyteStoichiometry } from '../types/electrolyte-stoichiometry.type';
import { ElectrolyteSalt } from './electrolyte-salt';
import { SolutionDataStore } from './solution-data-store';

/**
 * Chen electrolyte-NRTL mean molal activity coefficient for one salt.
 * Long range (4.87), short range (4.84)/(4.85)/(4.88), conversion (4.89).
 * No osmotic coefficient is printed for this model.
 */
export class ChenActivity {
  /** A_φ(T) from (4.100), T in kelvin. */
  static aPhi(temperatureK: number): number | undefined {
    if (!(temperatureK > 0)) return undefined;
    const c = ZEMAITIS_ACTIVITY;
    const t0 = c.CHEN_APH_T0;
    const x = (temperatureK - t0) / t0;
    const expX = Math.exp(x);
    const value = c.CHEN_APH_C0 * expX
      + c.CHEN_APH_C1 * expX * expX
      + c.CHEN_APH_C2 * Math.log(temperatureK / t0)
      + c.CHEN_APH_C3 * (temperatureK - t0)
      + c.CHEN_APH_C4 * (temperatureK * temperatureK - t0 * t0)
      + c.CHEN_APH_C5 * (t0 / temperatureK);
    return Number.isFinite(value) ? value : undefined;
  }

  static meanActivityCoefficient(
    molality: number,
    coefficients: ChenTauCoefficients,
    stoich: ElectrolyteStoichiometry,
    temperatureK: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_K,
    aPhi?: number,
  ): number | undefined {
    if (!(molality > 0)) return undefined;
    const aPhiValue = aPhi ?? ChenActivity.aPhi(temperatureK);
    if (aPhiValue === undefined) return undefined;
    const ms = ZEMAITIS_ACTIVITY.WATER_MOLAR_MASS_G_MOL;
    const nu = ElectrolyteSalt.nu(stoich);
    const denom = nu * molality + 1000 / ms;
    const xC = (stoich.nuPlus * molality) / denom;
    const xA = (stoich.nuMinus * molality) / denom;
    const xM = 1 - xC - xA;
    if (!(xM > 0) || !(xC > 0) || !(xA > 0)) return undefined;

    const alpha = ZEMAITIS_ACTIVITY.CHEN_ALPHA;
    const tauMca = coefficients.tauMca;
    const tauCam = coefficients.tauCam;
    const fCm = Math.exp(-alpha * tauCam);
    const fAm = fCm;
    const fMa = Math.exp(-alpha * tauMca);
    const fMc = fMa;

    const lnFPlusLc = ChenActivity.localCompositionCation(
      xC, xA, xM, stoich.zPlus, tauMca, tauCam, fCm, fAm, fMa, fMc,
    );
    const lnFMinusLc = ChenActivity.localCompositionAnion(
      xC, xA, xM, stoich.zMinus, tauMca, tauCam, fCm, fAm, fMa, fMc,
    );
    const lnFLc = (stoich.nuPlus * lnFPlusLc + stoich.nuMinus * lnFMinusLc) / nu;
    const lnFP = ChenActivity.longRange(
      xC, xA, stoich, aPhiValue, ms,
    );
    if (lnFP === undefined) return undefined;
    const lnF = lnFP + lnFLc;
    const lnGamma = lnF - Math.log(1 + 0.001 * ms * nu * molality);
    const gamma = Math.exp(lnGamma);
    return Number.isFinite(gamma) && gamma > 0 ? gamma : undefined;
  }

  static meanActivityForSolute(
    solute: string,
    molality: number,
    temperatureK: number = ZEMAITIS_ACTIVITY.REF_TEMPERATURE_K,
  ): number | undefined {
    const row = SolutionDataStore.correlation(solute, 'chenTau');
    if (!row || !SolutionDataStore.withinConcentration(row, molality)) return undefined;
    const chargeType = SolutionDataStore.chargeType(row);
    if (!chargeType) return undefined;
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    return ChenActivity.meanActivityCoefficient(
      molality,
      row.coefficients as ChenTauCoefficients,
      stoich,
      temperatureK,
    );
  }

  private static longRange(
    xC: number,
    xA: number,
    stoich: ElectrolyteStoichiometry,
    aPhi: number,
    ms: number,
  ): number | undefined {
    const ix = 0.5 * (stoich.zPlus ** 2 * xC + stoich.zMinus ** 2 * xA);
    if (!(ix > 0)) return undefined;
    const rho = ZEMAITIS_ACTIVITY.CHEN_RHO;
    const zz = ElectrolyteSalt.ionProduct(stoich);
    const sqrtIx = Math.sqrt(ix);
    const bracket = ((2 * zz) / rho) * Math.log(1 + rho * sqrtIx)
      + (zz * sqrtIx - 2 * ix ** 1.5) / (1 + rho * sqrtIx);
    return -Math.sqrt(1000 / ms) * aPhi * bracket;
  }

  /**
   * Cation short-range term (4.84). Charge factor is |z₊|
   * (summary card OCR prints z₋ for both ions).
   */
  private static localCompositionCation(
    xC: number,
    xA: number,
    xM: number,
    zPlus: number,
    tauMca: number,
    tauCam: number,
    fCm: number,
    fAm: number,
    fMa: number,
    fMc: number,
  ): number {
    const mix = xC * fCm + xA * fAm + xM;
    const term1 = (xM * xM * tauCam * fCm) / (mix * mix);
    const term2 = -(zPlus * xA * tauMca * xM * fMa) / ((xC + xM * fMa) ** 2);
    const term3 = (zPlus * xM * tauMca * fMc) / (xA + xM * fMc);
    return term1 + term2 + term3 - zPlus * tauMca - fCm * tauCam;
  }

  /** Anion short-range term (4.85). Charge factor is |z₋|. */
  private static localCompositionAnion(
    xC: number,
    xA: number,
    xM: number,
    zMinus: number,
    tauMca: number,
    tauCam: number,
    fCm: number,
    fAm: number,
    fMa: number,
    fMc: number,
  ): number {
    const mix = xC * fCm + xA * fAm + xM;
    const term1 = (xM * xM * tauCam * fAm) / (mix * mix);
    const term2 = -(zMinus * xC * tauMca * xM * fMc) / ((xA + xM * fMc) ** 2);
    const term3 = (zMinus * xM * tauMca * fMa) / (xC + xM * fMa);
    return term1 + term2 + term3 - zMinus * tauMca - fAm * tauCam;
  }
}
