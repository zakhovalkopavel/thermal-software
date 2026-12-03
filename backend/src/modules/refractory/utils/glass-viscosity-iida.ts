/**
 * Iida viscosity model — industrial mixed slag (literature A(T)/E(T)+Bi*).
 *
 *   η [Pa·s] = A(T) · η₀ · exp(E(T) / Bi*)
 *
 * Also hosts Mills/NPL liquidus estimation shared with Nakamoto.
 * Stateless — no DI.
 *
 * References: RefKey.Iida2000, RefKey.Kekkonen2012, RefKey.Liu2019.
 * Valid: T = 1300–1800 °C, CaF₂ ≤ 8 mol%, above liquidus.
 * NOT for glasses below liquidus — no softening/annealing points.
 */

import { IIDA_MODEL, MILLS_LIQUIDUS, MOLAR_MASSES } from '../data/viscosity-parameters.data';
import type { SlagViscosityResult } from '../types';
import { GlassComposition } from './glass-composition';
import { molarMassGramsPerMol } from '../../../common/chemistry';
import { celsiusToKelvin } from '../../../common/thermal/utils/temperature';

export class GlassViscosityIida {
  /**
   * Estimate liquidus temperature using the Mills/NPL linear regression.
   * T_liq [°C] = 1225 + Σ(k_i · W_i)
   */
  static estimateLiquidusMills(comp_wt_pct: Record<string, number>): number {
    let T = MILLS_LIQUIDUS.intercept;
    for (const [oxide, wt] of Object.entries(comp_wt_pct)) {
      const k = MILLS_LIQUIDUS.k[oxide];
      if (k !== undefined) T += k * wt;
    }
    return T;
  }

  /**
   * Calculate molten slag viscosity using the literature Iida model.
   *
   * @param comp_wt_pct   Normalised wt% oxide composition
   * @param temperature_C Temperature in °C (must be above liquidus)
   */
  static calcIidaViscosity(
    comp_wt_pct: Record<string, number>,
    temperature_C: number,
  ): SlagViscosityResult {
    const warnings: string[] = [];
    const T_K = celsiusToKelvin(temperature_C);

    const T_liq = GlassViscosityIida.estimateLiquidusMills(comp_wt_pct);
    const thermalState =
      temperature_C <= T_liq          ? 'BELOW_LIQUIDUS' :
      temperature_C <= T_liq + 50     ? 'NEAR_LIQUIDUS'  : 'ABOVE_LIQUIDUS';

    if (thermalState === 'BELOW_LIQUIDUS') {
      warnings.push(`T = ${temperature_C} °C is below estimated liquidus (${T_liq.toFixed(0)} °C) — viscosity undefined`);
      return { viscosity_Pas: NaN, logViscosity_Pas: NaN, temperature_C, liquidusTemperature_C: T_liq, thermalState, model: 'IIDA', warnings };
    }
    if (thermalState === 'NEAR_LIQUIDUS') {
      warnings.push(`T = ${temperature_C} °C is within 50 K of estimated liquidus (${T_liq.toFixed(0)} °C) — near-liquidus region, accuracy reduced`);
    }
    if (temperature_C < IIDA_MODEL.temperatureRange.min_C) {
      warnings.push(`T = ${temperature_C} °C below Iida valid range (${IIDA_MODEL.temperatureRange.min_C} °C)`);
    }
    if (temperature_C > IIDA_MODEL.temperatureRange.max_C) {
      warnings.push(`T = ${temperature_C} °C above Iida valid range (${IIDA_MODEL.temperatureRange.max_C} °C)`);
    }

    const molPct = GlassComposition.wtPctToMolPct(comp_wt_pct);
    const X_CaF2 = (molPct['CaF2'] ?? 0) / 100;
    if (X_CaF2 > IIDA_MODEL.CaF2_max_mol) {
      warnings.push(`CaF₂ = ${(X_CaF2 * 100).toFixed(1)} mol% exceeds Iida limit (${IIDA_MODEL.CaF2_max_mol * 100} mol%) — consider Nakamoto 2009`);
    }

    const xf = GlassViscosityIida.toMoleFractions(comp_wt_pct);

    let eta0 = 0;
    for (const [k, x] of Object.entries(xf)) {
      if (x > 0) eta0 += x * GlassViscosityIida.calcIdealComponentViscosity(k, T_K);
    }

    const { B_i, B_i_star, alpha_Al2O3 } = GlassViscosityIida.calcBasicity(comp_wt_pct, T_K);

    const A = GlassViscosityIida.evalPoly(IIDA_MODEL.A_poly, T_K);
    const E = GlassViscosityIida.evalPoly(IIDA_MODEL.E_poly, T_K);

    if (B_i_star <= 0 || !Number.isFinite(B_i_star)) {
      warnings.push('Iida Bi* ≤ 0 — composition outside basicity domain');
      return {
        viscosity_Pas: NaN,
        logViscosity_Pas: NaN,
        temperature_C,
        liquidusTemperature_C: Number(T_liq.toFixed(0)),
        thermalState,
        model: 'IIDA',
        B_i_simple: Number(B_i.toFixed(4)),
        B_i_star: Number(B_i_star.toFixed(4)),
        alpha_Al2O3: Number(alpha_Al2O3.toFixed(4)),
        E_activation: Number(E.toFixed(4)),
        A: Number(A.toFixed(6)),
        warnings,
      };
    }

    const viscosity_Pas = A * eta0 * Math.exp(E / B_i_star);
    const logViscosity_Pas = Math.log10(viscosity_Pas);

    return {
      viscosity_Pas:        Number(viscosity_Pas.toFixed(5)),
      logViscosity_Pas:     Number(logViscosity_Pas.toFixed(3)),
      temperature_C,
      liquidusTemperature_C: Number(T_liq.toFixed(0)),
      thermalState,
      model: 'IIDA',
      B_i_simple:    Number(B_i.toFixed(4)),
      B_i_star:      Number(B_i_star.toFixed(4)),
      alpha_Al2O3:   Number(alpha_Al2O3.toFixed(4)),
      E_activation:  Number(E.toFixed(4)),
      A:             Number(A.toFixed(6)),
      warnings,
    };
  }

  private static evalPoly(p: { c0: number; c1: number; c2: number }, T_K: number): number {
    return p.c0 + p.c1 * T_K + p.c2 * T_K * T_K;
  }

  private static toMoleFractions(comp_wt_pct: Record<string, number>): Record<string, number> {
    let molSum = 0;
    const mols: Record<string, number> = {};
    for (const [k, wt] of Object.entries(comp_wt_pct)) {
      if (wt > 0) {
        const M = MOLAR_MASSES[k] ?? (IIDA_MODEL.components[k] ? molarMassGramsPerMol(k) : undefined);
        if (M) { mols[k] = wt / M; molSum += mols[k]; }
      }
    }
    if (molSum === 0) throw new Error('Iida: no recognisable oxides in composition');
    const xf: Record<string, number> = {};
    for (const [k, m] of Object.entries(mols)) xf[k] = m / molSum;
    return xf;
  }

  /** η₀ᵢ [Pa·s] from Table 9 Arrhenius (stored in mPa·s). */
  private static calcIdealComponentViscosity(key: string, T_K: number): number {
    const c = IIDA_MODEL.components[key];
    if (!c) return 0;
    return 1e-3 * c.C_mPas * Math.exp(c.D_K / T_K);
  }

  private static calcBasicity(comp_wt_pct: Record<string, number>, T_K: number): {
    B_i: number;
    B_i_star: number;
    alpha_Al2O3: number;
  } {
    let num = 0;
    let den = 0;
    const W_Al2O3 = comp_wt_pct['Al2O3'] ?? 0;

    for (const [k, wt] of Object.entries(comp_wt_pct)) {
      if (k === 'Al2O3') continue;
      const a = IIDA_MODEL.alpha[k];
      if (!a || wt <= 0) continue;
      if (a.type === 'basic') num += a.value * wt;
      else den += a.value * wt;
    }
    const B_i = den > 0 ? num / den : 0;

    const aAbc = GlassViscosityIida.evalPoly(IIDA_MODEL.alphaAl2O3Poly.a, T_K);
    const bAbc = GlassViscosityIida.evalPoly(IIDA_MODEL.alphaAl2O3Poly.b, T_K);
    const cAbc = GlassViscosityIida.evalPoly(IIDA_MODEL.alphaAl2O3Poly.c, T_K);
    const alpha_Al2O3 = aAbc * B_i + bAbc * W_Al2O3 + cAbc;

    const den_star = den + alpha_Al2O3 * W_Al2O3;
    const B_i_star = den_star > 0 ? num / den_star : 0;

    return { B_i, B_i_star, alpha_Al2O3 };
  }
}
