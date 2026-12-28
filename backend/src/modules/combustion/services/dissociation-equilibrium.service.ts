import { Injectable } from '@nestjs/common';
import { GasPropertiesService } from '../../thermodynamics/services/gas-properties.service';
import { Species } from '../../thermodynamics/enums';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants';
import { luSolve } from '../../../common/utils/linear-algebra';
import { COMBUSTION, DISSOCIATION_REACTIONS } from '../constants';
import { GasFlows } from '../types';
import { DissociationReactionId } from '../types/dissociation-reaction-id.type';
import { totalMoles } from '../utils/gas-flows';

/**
 * Equilibrium dissociation of combustion products at (T, P).
 *
 *   CO2 ⇌ CO + ½ O2,   CO + H2O ⇌ CO2 + H2,   H2O ⇌ ½ H2 + OH,
 *   ½ H2 ⇌ H,          ½ O2 ⇌ O
 * (rWGS + rCO2 span H2O ⇌ H2 + ½ O2 and keep the Jacobian well-conditioned at low O2)
 *
 * K(T) = exp(−ΔG°(T) / RT) from NASA G; partial-pressure Kp uses P / P°.
 * Extents are solved by Newton with `luSolve`. N2, SO2 and inerts pass through.
 */
@Injectable()
export class DissociationEquilibriumService {
  constructor(private readonly gas: GasPropertiesService) {}

  /** Thermodynamic equilibrium constant K(T) [-] at the NASA standard pressure */
  equilibriumK(id: DissociationReactionId, T_K: number): number {
    let dG = 0;
    for (const [sp, v] of this.nuEntries(id)) {
      dG += v * this.gas.gibbsEnergy(sp, T_K);
    }
    return Math.exp(-dG / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T_K));
  }

  /**
   * Dissociate a product gas to equilibrium at T and P.
   * Species outside the five reactions (N2, SO2, Ar, …) keep their amounts.
   */
  apply(gas: GasFlows, T_K: number, P_Pa = COMBUSTION.ATMOSPHERIC_PRESSURE_PA): GasFlows {
    if (!(P_Pa > 0)) throw new Error('Dissociation equilibrium: pressure must be positive');

    const n0 = this.reactingMoles(gas);
    if (this.atomCount(n0) <= 0) return { ...gas };

    const nInert = Math.max(totalMoles(gas) - totalMoles(n0 as GasFlows), 0);
    const feasible = this.seed([...DISSOCIATION_REACTIONS.IDS], n0).active.filter(
      (id) => id === 'rWGS' || this.equilibriumK(id, T_K) >= DISSOCIATION_REACTIONS.NEGLIGIBLE_K,
    );
    const dissocHot = feasible.some(
      (id) => id !== 'rWGS' && this.equilibriumK(id, T_K) >= DISSOCIATION_REACTIONS.NEGLIGIBLE_K,
    );
    if (!dissocHot) return { ...gas };

    const seeded = this.seed(feasible, n0);
    if (seeded.active.length === 0) return { ...gas };

    const lnK = seeded.active.map((id) => Math.log(this.equilibriumK(id, T_K)));
    const converged = this.newton(seeded.n0, nInert, seeded.active, lnK, seeded.xi, P_Pa);
    if (!converged) {
      if (this.frozenUndissociated(seeded.n0, nInert, seeded.active, seeded.xi, lnK, P_Pa)) {
        return { ...gas };
      }
      throw new Error('Dissociation equilibrium: Newton iteration did not converge');
    }

    const n = this.molesAt(seeded.n0, seeded.active, seeded.xi);
    const out: GasFlows = { ...gas };
    for (const sp of DISSOCIATION_REACTIONS.REACTING) {
      if (n[sp] > DISSOCIATION_REACTIONS.MIN_MOLES) out[sp] = n[sp];
      else delete out[sp];
    }
    return out;
  }

  private reactingMoles(gas: GasFlows): Record<Species, number> {
    const n = {} as Record<Species, number>;
    for (const sp of DISSOCIATION_REACTIONS.REACTING) n[sp] = Math.max(gas[sp] ?? 0, 0);
    return n;
  }

  private atomCount(n: Record<Species, number>): number {
    return DISSOCIATION_REACTIONS.REACTING.reduce((s, sp) => s + n[sp], 0);
  }

  private nuEntries(id: DissociationReactionId): [Species, number][] {
    return Object.entries(DISSOCIATION_REACTIONS.NU[id]) as [Species, number][];
  }

  private nu(id: DissociationReactionId, sp: Species): number {
    return (DISSOCIATION_REACTIONS.NU[id] as Partial<Record<Species, number>>)[sp] ?? 0;
  }

  /**
   * Seed missing species in a feasible direction, then drop reactions that still
   * lack a participant (char gas with only CO and H2 cannot run CO2 dissociation).
   */
  private seed(
    ids: DissociationReactionId[],
    nStart: Record<Species, number>,
  ): { active: DissociationReactionId[]; xi: number[]; n0: Record<Species, number> } {
    const n = { ...nStart };
    const xi = ids.map(() => 0);
    const scale = Math.max(this.atomCount(nStart), DISSOCIATION_REACTIONS.MIN_MOLES);
    const seed = DISSOCIATION_REACTIONS.SEED_REL * scale;

    for (let pass = 0; pass < ids.length; pass++) {
      for (let i = 0; i < ids.length; i++) {
        if (this.allPresent(ids[i], n)) continue;
        const dir = this.seedDirection(ids[i], n, seed);
        if (dir === 0) continue;
        const step = Math.min(seed, 0.5 * this.maxDirectedExtent(n, ids[i], dir));
        if (!(step > 0)) continue;
        xi[i] += dir * step;
        this.addExtent(n, ids[i], dir * step);
      }
    }

    const active: DissociationReactionId[] = [];
    const kept: number[] = [];
    for (let i = 0; i < ids.length; i++) {
      if (!this.allPresent(ids[i], n)) continue;
      active.push(ids[i]);
      kept.push(xi[i]);
    }
    return { active, xi: kept, n0: nStart };
  }

  private allPresent(id: DissociationReactionId, n: Record<Species, number>): boolean {
    return this.nuEntries(id).every(([sp]) => n[sp] >= DISSOCIATION_REACTIONS.MIN_MOLES);
  }

  /** +1 forward, −1 reverse, 0 if neither direction can create the missing species */
  private seedDirection(id: DissociationReactionId, n: Record<Species, number>, seed: number): number {
    const missingProduct = this.nuEntries(id).some(([sp, v]) => v > 0 && n[sp] < DISSOCIATION_REACTIONS.MIN_MOLES);
    const missingReactant = this.nuEntries(id).some(([sp, v]) => v < 0 && n[sp] < DISSOCIATION_REACTIONS.MIN_MOLES);
    if (missingProduct && this.maxDirectedExtent(n, id, 1) >= seed) return 1;
    if (missingReactant && this.maxDirectedExtent(n, id, -1) >= seed) return -1;
    return 0;
  }

  private maxDirectedExtent(n: Record<Species, number>, id: DissociationReactionId, dir: number): number {
    let max = Infinity;
    for (const [sp, v] of this.nuEntries(id)) {
      const delta = v * dir;
      if (delta < 0) max = Math.min(max, n[sp] / -delta);
    }
    return Number.isFinite(max) ? max : 0;
  }

  private newton(
    n0: Record<Species, number>,
    nInert: number,
    active: readonly DissociationReactionId[],
    lnK: number[],
    xi: number[],
    P_Pa: number,
  ): boolean {
    const nEq = active.length;
    for (let iter = 0; iter < DISSOCIATION_REACTIONS.MAX_ITERATIONS; iter++) {
      const r = this.residuals(n0, nInert, active, xi, lnK, P_Pa);
      const rNorm = this.norm(r);
      if (r.every((v) => Math.abs(Math.expm1(v)) < DISSOCIATION_REACTIONS.KP_REL_TOL)) return true;

      const J = this.jacobian(n0, nInert, active, xi);
      let delta: number[];
      try {
        delta = luSolve(J, r.map((v) => -v)).x;
      } catch {
        throw new Error('Dissociation equilibrium: Jacobian is singular');
      }
      if (delta.some((v) => !Number.isFinite(v))) {
        throw new Error('Dissociation equilibrium: Jacobian is singular');
      }

      let scale = 1;
      let accepted = false;
      for (let h = 0; h < DISSOCIATION_REACTIONS.LINE_SEARCH_HALVES; h++) {
        const trial = xi.map((v, i) => v + scale * delta[i]);
        if (this.molesNonNegative(n0, active, trial)) {
          const r2 = this.residuals(n0, nInert, active, trial, lnK, P_Pa);
          if (this.norm(r2) <= rNorm) {
            for (let i = 0; i < nEq; i++) xi[i] = trial[i];
            accepted = true;
            break;
          }
        }
        scale *= 0.5;
      }
      if (!accepted) return false;
    }
    return this.residuals(n0, nInert, active, xi, lnK, P_Pa)
      .every((v) => Math.abs(Math.expm1(v)) < DISSOCIATION_REACTIONS.KP_REL_TOL);
  }

  /**
   * Low-T stall: products sit on the mole floor and every Q still exceeds K,
   * so the equilibrium composition is the undissociated feed.
   */
  private frozenUndissociated(
    n0: Record<Species, number>,
    nInert: number,
    active: readonly DissociationReactionId[],
    xi: number[],
    lnK: number[],
    P_Pa: number,
  ): boolean {
    const n = this.molesAt(n0, active, xi);
    const scale = Math.max(this.atomCount(n0), DISSOCIATION_REACTIONS.MIN_MOLES);
    const tiny = DISSOCIATION_REACTIONS.SEED_REL * scale;
    const productsTiny = active.every((id) =>
      this.nuEntries(id).every(([sp, v]) => v <= 0 || n[sp] <= tiny),
    );
    const wantsFewer = this.residuals(n0, nInert, active, xi, lnK, P_Pa)
      .every((v) => v > -DISSOCIATION_REACTIONS.RESIDUAL_TOL);
    return productsTiny && wantsFewer;
  }

  private residuals(
    n0: Record<Species, number>,
    nInert: number,
    active: readonly DissociationReactionId[],
    xi: number[],
    lnK: number[],
    P_Pa: number,
  ): number[] {
    const n = this.molesAt(n0, active, xi);
    const nTot = Math.max(totalMoles(n as GasFlows) + nInert, DISSOCIATION_REACTIONS.MIN_MOLES);
    const lnP = Math.log(P_Pa / DISSOCIATION_REACTIONS.P_REF_PA);
    return active.map((id, i) => this.lnQ(id, n, nTot, lnP) - lnK[i]);
  }

  /** ln Q = Σ ν_i ln(n_i / n_tot) + Δn ln(P / P°) */
  private lnQ(id: DissociationReactionId, n: Record<Species, number>, nTot: number, lnP: number): number {
    let lnQ = 0;
    let deltaN = 0;
    for (const [sp, v] of this.nuEntries(id)) {
      lnQ += v * Math.log(Math.max(n[sp], DISSOCIATION_REACTIONS.MIN_MOLES) / nTot);
      deltaN += v;
    }
    return lnQ + deltaN * lnP;
  }

  /** ∂ ln Q_i / ∂ ξ_j = Σ_k ν_ik ν_jk / n_k − Δn_i Δn_j / n_tot */
  private jacobian(
    n0: Record<Species, number>,
    nInert: number,
    active: readonly DissociationReactionId[],
    xi: number[],
  ): number[][] {
    const n = this.molesAt(n0, active, xi);
    const nTot = Math.max(totalMoles(n as GasFlows) + nInert, DISSOCIATION_REACTIONS.MIN_MOLES);
    return active.map((ri) => {
      const dNi = this.nuEntries(ri).reduce((s, [, v]) => s + v, 0);
      return active.map((rj) => {
        const dNj = this.nuEntries(rj).reduce((s, [, v]) => s + v, 0);
        let d = -dNi * dNj / nTot;
        for (const sp of DISSOCIATION_REACTIONS.REACTING) {
          const nk = Math.max(n[sp], DISSOCIATION_REACTIONS.MIN_MOLES);
          d += this.nu(ri, sp) * this.nu(rj, sp) / nk;
        }
        return d;
      });
    });
  }

  private molesAt(
    n0: Record<Species, number>,
    active: readonly DissociationReactionId[],
    xi: number[],
  ): Record<Species, number> {
    const n = { ...n0 };
    for (let i = 0; i < active.length; i++) this.addExtent(n, active[i], xi[i]);
    return n;
  }

  private addExtent(n: Record<Species, number>, id: DissociationReactionId, extent: number): void {
    for (const [sp, v] of this.nuEntries(id)) n[sp] += v * extent;
  }

  private molesNonNegative(
    n0: Record<Species, number>,
    active: readonly DissociationReactionId[],
    xi: number[],
  ): boolean {
    const n = this.molesAt(n0, active, xi);
    return DISSOCIATION_REACTIONS.REACTING.every((sp) => n[sp] >= -DISSOCIATION_REACTIONS.MIN_MOLES);
  }

  private norm(r: number[]): number {
    return Math.sqrt(r.reduce((s, v) => s + v * v, 0));
  }
}
