/**
 * Nakamoto structural viscosity model — aluminosilicate / CaF₂ slag.
 *
 *   η [Pa·s] = A · exp(E_V / R T)
 *   E_V = E / (1 + Σ α_i N_(NBO+FO)_i + Σ α_(j in Al) N_(Al-BO)_j)
 *
 * Refs: Nakamoto et al., ISIJ Int. 47(10):1409–1415 (2007);
 *       Nakamoto et al., ISIJ Int. 49(3):343–348 (2009, CaF₂).
 * Valid: T 1100–2100 °C (2007 Table 1 envelope), above liquidus;
 * CaF₂ path needs X(CaO) ≥ X(CaF₂) after fluoride remapping.
 * Stateless — no DI.
 */

import { NAKAMOTO_2007 } from '../data/viscosity-parameters.data';
import type { SlagViscosityResult } from '../types';
import { GlassViscosityIida } from './glass-viscosity-iida';
import { NakamotoFluorideRemap } from './nakamoto-fluoride-remap';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { celsiusToKelvin } from '../../../common/thermal/utils/temperature';

type AlphaSumResult = {
  alphaWeightedSum: number;
  usedCaF2Extension: boolean;
};

export class GlassViscosityNakamoto {
  /**
   * Calculate molten slag viscosity with the Nakamoto 2009 structural α model (extends 2007).
   *
   * @param comp_wt_pct   Normalised wt% oxide composition
   * @param temperature_C Temperature in °C (must be above liquidus)
   */
  static calcNakamotoViscosity(
    comp_wt_pct: Record<string, number>,
    temperature_C: number,
  ): SlagViscosityResult {
    const warnings: string[] = [];
    const T_K = celsiusToKelvin(temperature_C);

    const remap = NakamotoFluorideRemap.remapToOxideCaF2Basis(comp_wt_pct);
    warnings.push(...remap.warnings);
    const remapped = remap.composition_wt_pct;

    if (temperature_C < NAKAMOTO_2007.temperatureRange.min_C) {
      warnings.push(
        `T = ${temperature_C} °C below Nakamoto valid range (${NAKAMOTO_2007.temperatureRange.min_C} °C)`,
      );
    }
    if (temperature_C > NAKAMOTO_2007.temperatureRange.max_C) {
      warnings.push(
        `T = ${temperature_C} °C above Nakamoto valid range (${NAKAMOTO_2007.temperatureRange.max_C} °C)`,
      );
    }

    const T_liq = GlassViscosityIida.estimateLiquidusMills(remapped);
    const thermalState =
      temperature_C <= T_liq      ? 'BELOW_LIQUIDUS' :
      temperature_C <= T_liq + 50 ? 'NEAR_LIQUIDUS'  : 'ABOVE_LIQUIDUS';

    if (thermalState === 'BELOW_LIQUIDUS') {
      warnings.push(
        `T = ${temperature_C} °C is below estimated liquidus (${T_liq.toFixed(0)} °C) — viscosity undefined`,
      );
      return {
        viscosity_Pas: NaN,
        logViscosity_Pas: NaN,
        temperature_C,
        liquidusTemperature_C: T_liq,
        thermalState,
        model: 'NAKAMOTO_2007',
        warnings,
      };
    }
    if (thermalState === 'NEAR_LIQUIDUS') {
      warnings.push(
        `T = ${temperature_C} °C is within 50 K of estimated liquidus (${T_liq.toFixed(0)} °C) — near-liquidus region, accuracy reduced`,
      );
    }
    if (temperature_C > 1700 && (remapped['CaF2'] ?? 0) > 0) {
      warnings.push(
        `T = ${temperature_C} °C > 1700 °C with CaF₂ present — fluoride volatilisation may change actual composition`,
      );
    }

    const { X, ignored } = GlassViscosityNakamoto.toMoleFractions(remapped);
    if (ignored.length > 0) {
      warnings.push(
        `Components not modelled by Nakamoto 2009: ${ignored.join(', ')} — excluded from calculation`,
      );
    }

    const d = X['CaO'] ?? 0;
    const e = X['CaF2'] ?? 0;
    if (e > 0 && d < e) {
      warnings.push(
        `CaF₂ = ${(e * 100).toFixed(1)} mol% > CaO = ${(d * 100).toFixed(1)} mol% — Nakamoto 2009 requires CaO ≥ CaF₂; viscosity undefined`,
      );
      return {
        viscosity_Pas: NaN,
        logViscosity_Pas: NaN,
        temperature_C,
        liquidusTemperature_C: Number(T_liq.toFixed(0)),
        thermalState,
        model: 'NAKAMOTO_2007',
        warnings,
      };
    }

    const { alphaWeightedSum, usedCaF2Extension } =
      GlassViscosityNakamoto.alphaWeightedBondSum(X);
    if (usedCaF2Extension) {
      warnings.push('Using Nakamoto 2009 CaF₂ extension (O–Ca–F severance terms)');
    }

    const denom = 1 + alphaWeightedSum;
    const E_V = NAKAMOTO_2007.E_SiO2_J / denom;
    const viscosity_Pas =
      NAKAMOTO_2007.A *
      Math.exp(E_V / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T_K));
    const logViscosity_Pas = Math.log10(viscosity_Pas);

    return {
      viscosity_Pas: Number(viscosity_Pas.toFixed(5)),
      logViscosity_Pas: Number(logViscosity_Pas.toFixed(3)),
      temperature_C,
      liquidusTemperature_C: Number(T_liq.toFixed(0)),
      thermalState,
      model: 'NAKAMOTO_2007',
      E_V_J_mol: Number(E_V.toFixed(0)),
      alphaWeightedSum: Number(alphaWeightedSum.toFixed(6)),
      A: NAKAMOTO_2007.A,
      warnings,
    };
  }

  private static toMoleFractions(comp_wt_pct: Record<string, number>): {
    X: Record<string, number>;
    ignored: string[];
  } {
    let molSum = 0;
    const mols: Record<string, number> = {};
    const ignored: string[] = [];
    for (const [k, wt] of Object.entries(comp_wt_pct)) {
      if (!(wt > 0)) continue;
      const M = NAKAMOTO_2007.molarMass[k];
      if (M === undefined) {
        ignored.push(k);
        continue;
      }
      mols[k] = wt / M;
      molSum += mols[k];
    }
    if (molSum === 0) throw new Error('Nakamoto: no recognised slag components found');
    const X: Record<string, number> = {};
    for (const [k, m] of Object.entries(mols)) X[k] = m / molSum;
    return { X, ignored };
  }

  /** Σ α_i N_(NBO+FO)_i + Σ α_(j in Al) N_(Al-BO)_j */
  private static alphaWeightedBondSum(X: Record<string, number>): AlphaSumResult {
    const e = X['CaF2'] ?? 0;
    if (e > 0) return GlassViscosityNakamoto.alphaSumWithCaF2(X);
    return { ...GlassViscosityNakamoto.alphaSumOxideOnly(X), usedCaF2Extension: false };
  }

  private static alphaSumOxideOnly(X: Record<string, number>): {
    alphaWeightedSum: number;
  } {
    const a = X['SiO2'] ?? 0;
    const c = X['Al2O3'] ?? 0;
    const basics = NAKAMOTO_2007.basicOxides;
    const b: Record<string, number> = {};
    let sumB = 0;
    for (const ox of basics) {
      const bi = X[ox] ?? 0;
      if (bi > 0) {
        b[ox] = bi;
        sumB += bi;
      }
    }

    // Binary SiO₂–Al₂O₃ (no basics)
    if (sumB === 0) {
      const denom = 2 * a + 3 * c;
      if (denom <= 0) return { alphaWeightedSum: 0 };
      return {
        alphaWeightedSum: NAKAMOTO_2007.alpha['Al2O3'] * (3 * c) / denom,
      };
    }

    // Single basic + optional Al (ternary / binary basic)
    const basicKeys = Object.keys(b);
    if (basicKeys.length === 1 && c === 0) {
      const bi = b[basicKeys[0]];
      const denom = 2 * a + bi;
      return {
        alphaWeightedSum: NAKAMOTO_2007.alpha[basicKeys[0]] * bi / denom,
      };
    }
    if (basicKeys.length === 1) {
      const ox = basicKeys[0];
      const bi = b[ox];
      const denom = 2 * a + bi + 3 * c;
      if (bi >= c) {
        return {
          alphaWeightedSum:
            NAKAMOTO_2007.alphaInAl[ox] * (4 * c) / denom +
            NAKAMOTO_2007.alpha[ox] * (bi - c) / denom,
        };
      }
      return {
        alphaWeightedSum:
          NAKAMOTO_2007.alphaInAl[ox] * (4 * bi) / denom +
          NAKAMOTO_2007.alpha['Al2O3'] * (3 * (c - bi)) / denom,
      };
    }

    // Multi-component
    const denom = 2 * a + sumB + 3 * c;
    if (sumB >= c) {
      let sum = 0;
      for (const ox of basicKeys) {
        const bi = b[ox];
        const share = bi / sumB;
        sum += NAKAMOTO_2007.alphaInAl[ox] * (4 * c * share) / denom;
        sum += NAKAMOTO_2007.alpha[ox] * (bi - c * share) / denom;
      }
      return { alphaWeightedSum: sum };
    }
    let sum = NAKAMOTO_2007.alpha['Al2O3'] * (3 * (c - sumB)) / denom;
    for (const ox of basicKeys) {
      sum += NAKAMOTO_2007.alphaInAl[ox] * (4 * b[ox]) / denom;
    }
    return { alphaWeightedSum: sum };
  }

  /** Nakamoto 2009 — requires X(CaO) ≥ X(CaF₂); caller already checked. */
  private static alphaSumWithCaF2(X: Record<string, number>): AlphaSumResult {
    const a = X['SiO2'] ?? 0;
    const c = X['Al2O3'] ?? 0;
    const d = X['CaO'] ?? 0;
    const e = X['CaF2'] ?? 0;
    const others = NAKAMOTO_2007.otherBasicOxides;
    const b: Record<string, number> = {};
    let sumB = 0;
    for (const ox of others) {
      const bi = X[ox] ?? 0;
      if (bi > 0) {
        b[ox] = bi;
        sumB += bi;
      }
    }
    const dEff = d - e;
    const pool = sumB + d; // charge-share denominator (Σ bᵢ + d)
    const denom = 2 * a + sumB + 3 * c + d;
    const effectiveBasics = sumB + dEff;

    // Al-rich with fluoride: 2007-style excess-Al branch + CaF₂ NBO term
    if (effectiveBasics < c && denom > 0) {
      let sum = NAKAMOTO_2007.alpha['CaF2'] * e / denom;
      sum += NAKAMOTO_2007.alpha['Al2O3'] * (3 * (c - effectiveBasics)) / denom;
      for (const ox of Object.keys(b)) {
        sum += NAKAMOTO_2007.alphaInAl[ox] * (4 * b[ox]) / denom;
      }
      if (dEff > 0) {
        sum += NAKAMOTO_2007.alphaInAl['CaO'] * (4 * dEff) / denom;
      }
      return { alphaWeightedSum: sum, usedCaF2Extension: true };
    }

    let sum = NAKAMOTO_2007.alpha['CaF2'] * e / denom;
    if (pool > 0) {
      for (const ox of Object.keys(b)) {
        const bi = b[ox];
        const share = bi / pool;
        sum += NAKAMOTO_2007.alphaInAl[ox] * (4 * c * share) / denom;
        sum += NAKAMOTO_2007.alpha[ox] * (bi - c * share) / denom;
      }
      if (dEff > 0 || c > 0) {
        const shareCa = dEff / pool;
        sum += NAKAMOTO_2007.alphaInAl['CaO'] * (4 * c * shareCa) / denom;
        sum += NAKAMOTO_2007.alpha['CaO'] * (dEff - c * shareCa) / denom;
      }
    }
    return { alphaWeightedSum: sum, usedCaF2Extension: true };
  }
}
