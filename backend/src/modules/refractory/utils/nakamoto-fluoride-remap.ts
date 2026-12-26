/**
 * Rewrite slag fluorides onto Nakamoto 2009 CaF₂ + free-oxide basis.
 *
 * All F is counted as CaF₂ via exchange with free CaO; the cation appears as
 * free oxide (Na₂O, K₂O, MgO, …). Stateless — no DI.
 */

import { NAKAMOTO_FLUORIDE_EXCHANGE } from '../constants/nakamoto-fluoride-exchange.constants';
import type { NakamotoFluorideRemapResult } from '../types/nakamoto-fluoride-remap-result.type';
import { molarMassGramsPerMol } from '../../../common/chemistry';

export class NakamotoFluorideRemap {
  /**
   * CaF₂-equivalent mole fraction of the melt (all F counted as CaF₂),
   * for Iida / Nakamoto routing. Does not mutate composition.
   */
  static equivalentCaF2MoleFraction(comp_wt_pct: Record<string, number>): number {
    let molSum = 0;
    let caF2Eq = 0;
    for (const [k, wt] of Object.entries(comp_wt_pct)) {
      if (!(wt > 0)) continue;
      let M: number;
      try {
        M = molarMassGramsPerMol(k);
      } catch {
        continue;
      }
      const n = wt / M;
      molSum += n;
      if (k === 'CaF2') caF2Eq += n;
      else if (k in NAKAMOTO_FLUORIDE_EXCHANGE) {
        const ex = NAKAMOTO_FLUORIDE_EXCHANGE[k as keyof typeof NAKAMOTO_FLUORIDE_EXCHANGE];
        caF2Eq += n * ex.caF2PerMol;
      }
    }
    return molSum > 0 ? caF2Eq / molSum : 0;
  }

  /**
   * Exchange NaF/KF/…/F with free CaO → CaF₂ + free oxide; renormalise to wt%.
   */
  static remapToOxideCaF2Basis(
    comp_wt_pct: Record<string, number>,
  ): NakamotoFluorideRemapResult {
    const warnings: string[] = [];
    const moles: Record<string, number> = {};
    const passthroughMass: Record<string, number> = {};

    for (const [k, wt] of Object.entries(comp_wt_pct)) {
      if (!(wt > 0)) continue;
      try {
        moles[k] = (moles[k] ?? 0) + wt / molarMassGramsPerMol(k);
      } catch {
        warnings.push(`Nakamoto fluoride remap: unknown component ${k} — kept by mass`);
        passthroughMass[k] = (passthroughMass[k] ?? 0) + wt;
      }
    }

    let caODemand = 0;
    for (const key of NakamotoFluorideRemap.exchangeKeys()) {
      const n = moles[key] ?? 0;
      if (n > 0) caODemand += n * NAKAMOTO_FLUORIDE_EXCHANGE[key].caOPerMol;
    }

    const hasExchange = caODemand > 0;
    let exchangeFraction = 1;
    const residualFluorides: string[] = [];

    if (hasExchange) {
      const caOAvail = moles['CaO'] ?? 0;
      exchangeFraction = caODemand > 0 ? Math.min(1, caOAvail / caODemand) : 1;
      if (exchangeFraction < 1) {
        warnings.push(
          `Insufficient CaO for full fluoride→CaF₂ exchange ` +
            `(need ${caODemand.toFixed(4)} mol, have ${caOAvail.toFixed(4)}); ` +
            `converted ${(exchangeFraction * 100).toFixed(1)}% of non-CaF₂ fluorides`,
        );
      }

      for (const key of NakamotoFluorideRemap.exchangeKeys()) {
        const n = moles[key] ?? 0;
        if (!(n > 0)) continue;
        const ex = NAKAMOTO_FLUORIDE_EXCHANGE[key];
        const converted = n * exchangeFraction;
        const residual = n - converted;
        if (residual > 1e-12) {
          moles[key] = residual;
          residualFluorides.push(key);
        } else {
          delete moles[key];
        }

        moles['CaF2'] = (moles['CaF2'] ?? 0) + converted * ex.caF2PerMol;
        moles['CaO'] = (moles['CaO'] ?? 0) - converted * ex.caOPerMol;
        if (ex.oxide && ex.oxidePerMol > 0) {
          moles[ex.oxide] = (moles[ex.oxide] ?? 0) + converted * ex.oxidePerMol;
        }
        warnings.push(
          `Remapped ${key}: +${(converted * ex.caF2PerMol).toFixed(4)} mol CaF₂` +
            (ex.oxide ? `, +${(converted * ex.oxidePerMol).toFixed(4)} mol ${ex.oxide}` : '') +
            `, −${(converted * ex.caOPerMol).toFixed(4)} mol CaO`,
        );
      }
      if ((moles['CaO'] ?? 0) < 1e-12) delete moles['CaO'];
      if ((moles['Li2O'] ?? 0) > 0) {
        warnings.push(
          'Li₂O from LiF remap is not in the Nakamoto α table — excluded from viscosity terms',
        );
      }
    }

    return {
      composition_wt_pct: NakamotoFluorideRemap.molesAndPassthroughToWtPct(
        moles,
        passthroughMass,
      ),
      exchanged: hasExchange,
      exchangeFraction,
      residualFluorides,
      warnings,
    };
  }

  private static molesAndPassthroughToWtPct(
    moles: Record<string, number>,
    passthroughMass: Record<string, number>,
  ): Record<string, number> {
    const masses: Record<string, number> = { ...passthroughMass };
    for (const [k, n] of Object.entries(moles)) {
      if (!(n > 1e-15)) continue;
      masses[k] = (masses[k] ?? 0) + n * molarMassGramsPerMol(k);
    }
    let sum = 0;
    for (const m of Object.values(masses)) sum += m;
    if (sum <= 0) return {};
    const out: Record<string, number> = {};
    for (const [k, m] of Object.entries(masses)) out[k] = (m / sum) * 100;
    return out;
  }

  private static exchangeKeys(): (keyof typeof NAKAMOTO_FLUORIDE_EXCHANGE)[] {
    return Object.keys(NAKAMOTO_FLUORIDE_EXCHANGE) as (keyof typeof NAKAMOTO_FLUORIDE_EXCHANGE)[];
  }
}
