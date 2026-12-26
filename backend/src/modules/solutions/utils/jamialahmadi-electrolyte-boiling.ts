import { brentq } from '../../../common/utils/root-finding';
import { JAMIALAHMADI_ELECTROLYTE } from '../constants/jamialahmadi-electrolyte.constants';
import { JAMIALAHMADI_BOILING_POINT } from '../data/jamialahmadi-boiling-point.data';
import { JamialahmadiBoilingInput } from '../types/jamialahmadi-boiling-input.type';

/**
 * Jamialahmadi 2004 electrolyte pool-boiling coefficient, eq. (41).
 * Stateless. Property values are supplied by the caller.
 */
export class JamialahmadiElectrolyteBoiling {
  static row(solute: string) {
    return JAMIALAHMADI_BOILING_POINT.find((item) => item.solute === solute);
  }

  static concentrationKgM3(massFraction: number, densityKgM3: number): number | undefined {
    if (!(massFraction > 0) || !(densityKgM3 > 0)) return undefined;
    return massFraction * densityKgM3;
  }

  static covers(solute: string, concentrationKgM3: number): boolean {
    const row = JamialahmadiElectrolyteBoiling.row(solute);
    if (!row || !(concentrationKgM3 > 0)) return false;
    return concentrationKgM3 >= row.cMin_kg_m3 && concentrationKgM3 <= row.cMax_kg_m3;
  }

  static theta(heatFluxWm2: number, densityKgM3: number, latentHeatJKg: number): number | undefined {
    const denom = JAMIALAHMADI_ELECTROLYTE.RW
      * densityKgM3
      * JAMIALAHMADI_ELECTROLYTE.MASS_TRANSFER_M_S
      * latentHeatJKg;
    if (!(heatFluxWm2 > 0) || !(denom > 0)) return undefined;
    return (JAMIALAHMADI_ELECTROLYTE.B0 * heatFluxWm2) / denom;
  }

  static gorenfloAlpha(input: JamialahmadiBoilingInput, heatFluxWm2: number): number | undefined {
    const pr = input.reducedPressure;
    if (!(pr > 0) || !(pr < 1) || !(heatFluxWm2 > 0)) return undefined;
    const waterProduct = input.waterLambdaWmK * input.waterDensityKgM3 * input.waterHeatCapacityJKgK;
    const mixProduct = input.lambdaWmK * input.densityKgM3 * input.heatCapacityJKgK;
    if (!(waterProduct > 0) || !(mixProduct > 0)) return undefined;
    const qKw = heatFluxWm2 / JAMIALAHMADI_ELECTROLYTE.W_PER_KW;
    const n = JAMIALAHMADI_ELECTROLYTE.FQ_N_INTERCEPT
      - JAMIALAHMADI_ELECTROLYTE.FQ_N_PR_COEFF * (pr ** JAMIALAHMADI_ELECTROLYTE.FQ_N_PR_EXP);
    const fq = (qKw / JAMIALAHMADI_ELECTROLYTE.Q0_KW_M2) ** n;
    const fp = JAMIALAHMADI_ELECTROLYTE.FP_PR_COEFF * (pr ** JAMIALAHMADI_ELECTROLYTE.FP_PR_EXP)
      + JAMIALAHMADI_ELECTROLYTE.FP_LINEAR * pr
      + pr / (1 - pr);
    const fwm = (mixProduct / waterProduct) ** JAMIALAHMADI_ELECTROLYTE.FWM_EXP;
    const alphaKw = JAMIALAHMADI_ELECTROLYTE.ALPHA0_KW_M2K * fq * fp * fwm;
    if (!Number.isFinite(alphaKw) || !(alphaKw > 0)) return undefined;
    return alphaKw * JAMIALAHMADI_ELECTROLYTE.W_PER_KW;
  }

  static alphaAtHeatFlux(
    input: JamialahmadiBoilingInput,
    heatFluxWm2: number,
  ): number | undefined {
    const row = JamialahmadiElectrolyteBoiling.row(input.solute);
    if (!row || !JamialahmadiElectrolyteBoiling.covers(input.solute, input.concentrationKgM3)) {
      return undefined;
    }
    const qKw = heatFluxWm2 / JAMIALAHMADI_ELECTROLYTE.W_PER_KW;
    if (qKw < JAMIALAHMADI_ELECTROLYTE.Q_MIN_KW_M2 || qKw > JAMIALAHMADI_ELECTROLYTE.Q_MAX_KW_M2) {
      return undefined;
    }
    const alphaGo = JamialahmadiElectrolyteBoiling.gorenfloAlpha(input, heatFluxWm2);
    const theta = JamialahmadiElectrolyteBoiling.theta(
      heatFluxWm2, input.densityKgM3, input.latentHeatJKg,
    );
    if (alphaGo === undefined || theta === undefined) return undefined;
    const sigmoid = Math.exp(
      JAMIALAHMADI_ELECTROLYTE.SIGMOID_EXP_OFFSET
        - JAMIALAHMADI_ELECTROLYTE.SIGMOID_STEEPNESS * qKw,
    );
    const idealTerm = (1 + sigmoid)
      / (alphaGo * (JAMIALAHMADI_ELECTROLYTE.SIGMOID_DENOM_OFFSET + sigmoid));
    const massTerm = (row.a1_K_m3_kg * (input.concentrationKgM3 ** row.a2) / heatFluxWm2)
      * (Math.exp(row.a2 * theta) - 1);
    const resistance = idealTerm + massTerm;
    if (!Number.isFinite(resistance) || !(resistance > 0)) return undefined;
    return 1 / resistance;
  }

  /** Given wall-to-bulk difference ΔT = q / α, solve eq. (41) for α. */
  static alphaFromSuperheat(
    input: JamialahmadiBoilingInput,
    superheatK: number,
  ): number | undefined {
    if (!(superheatK > 0)) return undefined;
    const qMin = JAMIALAHMADI_ELECTROLYTE.Q_MIN_KW_M2 * JAMIALAHMADI_ELECTROLYTE.W_PER_KW;
    const qMax = JAMIALAHMADI_ELECTROLYTE.Q_MAX_KW_M2 * JAMIALAHMADI_ELECTROLYTE.W_PER_KW;
    const residual = (heatFluxWm2: number): number => {
      const alpha = JamialahmadiElectrolyteBoiling.alphaAtHeatFlux(input, heatFluxWm2);
      if (alpha === undefined) return Number.NaN;
      return alpha * superheatK - heatFluxWm2;
    };
    const samples = JAMIALAHMADI_ELECTROLYTE.Q_SAMPLES;
    let previousQ = qMin;
    let previousR = residual(previousQ);
    for (let i = 1; i <= samples; i += 1) {
      const heatFluxWm2 = qMin + ((qMax - qMin) * i) / samples;
      const currentR = residual(heatFluxWm2);
      if (Number.isFinite(previousR) && Math.abs(previousR) <= JAMIALAHMADI_ELECTROLYTE.ROOT_TOL) {
        return JamialahmadiElectrolyteBoiling.alphaAtHeatFlux(input, previousQ);
      }
      if (Number.isFinite(previousR) && Number.isFinite(currentR) && previousR * currentR <= 0) {
        try {
          const root = brentq(
            residual, previousQ, heatFluxWm2, JAMIALAHMADI_ELECTROLYTE.ROOT_TOL,
          ).root;
          return JamialahmadiElectrolyteBoiling.alphaAtHeatFlux(input, root);
        } catch {
          return undefined;
        }
      }
      previousQ = heatFluxWm2;
      previousR = currentR;
    }
    return undefined;
  }
}
