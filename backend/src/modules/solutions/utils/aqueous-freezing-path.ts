import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { AqueousLiquidusBranch } from '../types/aqueous-liquidus-branch.type';
import { AqueousPhaseSystem } from '../types/aqueous-phase-system.type';
import { AqueousCurve } from './aqueous-curve';

/**
 * Continuous freezing path: ice (or an axis-start solid limb) then salt/hydrate
 * branches in stored order. Branch selection keeps the stored `phase` string.
 */
export class AqueousFreezingPath {
  static readonly BOILING_PHASE = 'boiling';
  static readonly ICE_PHASE = 'ice';

  static freezingBranches(system: AqueousPhaseSystem): AqueousLiquidusBranch[] {
    return (system.liquidus ?? []).filter((branch) => branch.phase !== AqueousFreezingPath.BOILING_PHASE);
  }

  static boilingBranches(system: AqueousPhaseSystem): AqueousLiquidusBranch[] {
    return (system.liquidus ?? []).filter((branch) => branch.phase === AqueousFreezingPath.BOILING_PHASE);
  }

  static iceBranch(system: AqueousPhaseSystem): AqueousLiquidusBranch | undefined {
    const freezing = AqueousFreezingPath.freezingBranches(system);
    const named = freezing.find((branch) => branch.phase === AqueousFreezingPath.ICE_PHASE);
    if (named) return named;
    const first = freezing[0];
    if (!first) return undefined;
    return AqueousFreezingPath.startsOnWaterAxis(first) ? first : undefined;
  }

  static saltBranches(system: AqueousPhaseSystem): AqueousLiquidusBranch[] {
    const ice = AqueousFreezingPath.iceBranch(system);
    return AqueousFreezingPath.freezingBranches(system).filter((branch) => branch !== ice);
  }

  /** Ice evaluation is allowed only when the ice start is the axis at 0 °C. */
  static iceReady(system: AqueousPhaseSystem): boolean {
    const ice = AqueousFreezingPath.iceBranch(system);
    if (!ice || !AqueousCurve.hasFits(ice)) return false;
    const start = AqueousCurve.startPoint(ice);
    if (!start) return false;
    return Math.abs(start[0]) <= AQUEOUS_DIAGRAM.ICE_AXIS_WT_TOL
      && Math.abs(start[1]) <= AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C;
  }

  static iceContinuous(system: AqueousPhaseSystem): boolean {
    if (!AqueousFreezingPath.iceReady(system)) return false;
    const ice = AqueousFreezingPath.iceBranch(system)!;
    const next = AqueousFreezingPath.saltBranches(system)[0];
    if (!next) return AqueousFreezingPath.branchContinuous(ice);
    return AqueousFreezingPath.joins(ice, next);
  }

  /**
   * Salt/hydrate spans that are continuous and start at a stored invariant,
   * or join a previous usable salt span.
   */
  static usableSaltBranches(system: AqueousPhaseSystem): AqueousLiquidusBranch[] {
    const salt = AqueousFreezingPath.saltBranches(system);
    const iceOk = AqueousFreezingPath.iceContinuous(system);
    const kept: AqueousLiquidusBranch[] = [];
    for (let i = 0; i < salt.length; i += 1) {
      const branch = salt[i];
      if (!AqueousCurve.hasFits(branch) || !AqueousFreezingPath.branchContinuous(branch)) {
        continue;
      }
      const previous = kept[kept.length - 1];
      if (previous && AqueousFreezingPath.joins(previous, branch)) {
        kept.push(branch);
        continue;
      }
      if (iceOk && i === 0) {
        const ice = AqueousFreezingPath.iceBranch(system);
        if (ice && AqueousFreezingPath.joins(ice, branch)) {
          kept.push(branch);
          continue;
        }
      }
      if (AqueousFreezingPath.startsAtInvariant(system, branch)) {
        kept.push(branch);
      }
    }
    return kept;
  }

  static eutecticTemperatureC(system: AqueousPhaseSystem): number | undefined {
    const ice = AqueousFreezingPath.iceBranch(system);
    const end = ice ? AqueousCurve.endPoint(ice) : undefined;
    if (end && AqueousFreezingPath.iceReady(system)) return end[1];
    const salt = AqueousFreezingPath.usableSaltBranches(system)[0];
    const start = salt ? AqueousCurve.startPoint(salt) : undefined;
    return start?.[1];
  }

  static iceMinimumC(system: AqueousPhaseSystem): number | undefined {
    const ice = AqueousFreezingPath.iceBranch(system);
    const span = ice ? AqueousCurve.temperatureSpanC(ice) : undefined;
    return span?.min;
  }

  static saltRichEndC(system: AqueousPhaseSystem): number | undefined {
    const salt = AqueousFreezingPath.usableSaltBranches(system);
    const last = salt[salt.length - 1];
    const end = last ? AqueousCurve.endPoint(last) : undefined;
    return end?.[1];
  }

  static freezingTemperatureC(system: AqueousPhaseSystem, wtPercent: number): number | undefined {
    const ice = AqueousFreezingPath.iceBranch(system);
    if (ice && AqueousFreezingPath.iceReady(system)) {
      const iceT = AqueousCurve.temperatureAtWt(ice, wtPercent);
      if (iceT !== undefined) return iceT;
    }
    let best: number | undefined;
    for (const branch of AqueousFreezingPath.usableSaltBranches(system)) {
      const temperatureC = AqueousCurve.temperatureAtWt(branch, wtPercent);
      if (temperatureC === undefined) continue;
      if (best === undefined || temperatureC > best) best = temperatureC;
    }
    return best;
  }

  static boilingTemperatureC(system: AqueousPhaseSystem, wtPercent: number): number | undefined {
    for (const branch of AqueousFreezingPath.boilingBranches(system)) {
      if (!AqueousCurve.hasFits(branch)) continue;
      const temperatureC = AqueousCurve.temperatureAtWt(branch, wtPercent);
      if (temperatureC !== undefined) return temperatureC;
    }
    return undefined;
  }

  static boilingReady(system: AqueousPhaseSystem): boolean {
    const boiling = AqueousFreezingPath.boilingBranches(system);
    return boiling.length > 0 && boiling.every((branch) => AqueousCurve.hasFits(branch));
  }

  private static startsOnWaterAxis(branch: AqueousLiquidusBranch): boolean {
    const start = AqueousCurve.startPoint(branch);
    if (!start) return false;
    return Math.abs(start[0]) <= AQUEOUS_DIAGRAM.ICE_AXIS_WT_TOL
      && Math.abs(start[1]) <= AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C;
  }

  private static branchContinuous(branch: AqueousLiquidusBranch): boolean {
    const fits = branch.fits ?? [];
    for (let i = 1; i < fits.length; i += 1) {
      if (!AqueousFreezingPath.pointsJoin(fits[i - 1].to, fits[i].from)) return false;
    }
    return fits.length > 0;
  }

  private static joins(left: AqueousLiquidusBranch, right: AqueousLiquidusBranch): boolean {
    const end = AqueousCurve.endPoint(left);
    const start = AqueousCurve.startPoint(right);
    return Boolean(end && start && AqueousFreezingPath.pointsJoin(end, start));
  }

  private static pointsJoin(left: [number, number], right: [number, number]): boolean {
    return Math.abs(left[0] - right[0]) <= AQUEOUS_DIAGRAM.JOIN_WT_TOL
      && Math.abs(left[1] - right[1]) <= AQUEOUS_DIAGRAM.JOIN_T_TOL_C;
  }

  private static startsAtInvariant(
    system: AqueousPhaseSystem,
    branch: AqueousLiquidusBranch,
  ): boolean {
    const start = AqueousCurve.startPoint(branch);
    if (!start) return false;
    const solute = system.components.find((name) => name !== 'H2O');
    return (system.invariantPoints ?? []).some((point) => {
      const wt = solute ? point.liquid_wt?.[solute] : undefined;
      const wtOk = wt === undefined || Math.abs(wt - start[0]) <= AQUEOUS_DIAGRAM.JOIN_WT_TOL;
      return wtOk && Math.abs(point.temperature_C - start[1]) <= AQUEOUS_DIAGRAM.JOIN_T_TOL_C;
    });
  }
}
