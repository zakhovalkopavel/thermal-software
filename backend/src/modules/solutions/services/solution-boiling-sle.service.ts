import { Injectable } from '@nestjs/common';
import { brentq } from '../../../common/utils/root-finding';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SolutionPropertyQuery } from '../../heat-treatment/types/solution-property-query.type';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { CONDE_SOLUTE } from '../constants/conde-solute.constants';
import { SolutionLiquidSpan } from '../types/solution-liquid-span.type';
import { SolutionWindowState } from '../types/solution-window-state.type';
import { AqueousDiagramStore } from '../utils/aqueous-diagram-store';
import { AqueousSle } from '../utils/aqueous-sle';
import { SolutionPrediction } from '../utils/solution-prediction';
import { SolutionActivityBoilingService } from './solution-activity-boiling.service';
import { SolutionCondeSleService } from './solution-conde-sle.service';

/**
 * Boiling, freeze-out, salt saturation, and the homogeneous liquid window.
 * LiCl and CaCl₂ stay on Conde. Other confirmed salts use diagram fits at 1 atm.
 */
@Injectable()
export class SolutionBoilingSleService {
  constructor(
    private readonly activityBoiling: SolutionActivityBoilingService,
    private readonly conde: SolutionCondeSleService,
  ) {}

  boiling(solute: string, massFraction: number, pressurePa: number): PropertyPrediction {
    const temperature = this.boilingTemperature(solute, massFraction, pressurePa);
    if (temperature === undefined) {
      return SolutionPrediction.refused(this.boilingRefusal(solute, pressurePa));
    }
    if (this.useDiagramBoiling(solute, pressurePa)) {
      return AqueousSle.ready(solute, temperature, 'K');
    }
    return this.activityBoiling.ready(solute, temperature, 'K');
  }

  saturation(solute: string, temperatureK: number): PropertyPrediction {
    if (this.usesConde(solute)) return this.conde.saturation(solute, temperatureK);
    const hit = AqueousSle.saturation(solute, temperatureK);
    if (hit === undefined) {
      return SolutionPrediction.refused('No salt-solubility root on a confirmed diagram limb');
    }
    return AqueousSle.ready(solute, hit, '1');
  }

  freezeOut(solute: string, temperatureK: number): PropertyPrediction {
    if (this.usesConde(solute)) return this.conde.freezeOut(solute, temperatureK);
    const hit = AqueousSle.freezeOut(solute, temperatureK);
    if (hit === undefined) {
      return SolutionPrediction.refused(this.freezeOutRefusal(solute));
    }
    return AqueousSle.ready(solute, hit, '1');
  }

  boilingSaturation(solute: string, pressurePa: number): PropertyPrediction {
    const hi = this.usesConde(solute)
      ? AQUEOUS_DIAGRAM.MASS_FRACTION_OPEN_MAX
      : (AqueousSle.boilingMassFractionMax(solute) ?? AQUEOUS_DIAGRAM.MASS_FRACTION_OPEN_MAX);
    const residual = (xi: number): number => {
      const temperature = this.boilingTemperature(solute, xi, pressurePa);
      if (temperature === undefined) return Number.NaN;
      const sat = this.saturationValue(solute, temperature);
      if (sat === undefined) return Number.NaN;
      return sat - xi;
    };
    const root = this.signChangeRoot(residual, AQUEOUS_DIAGRAM.BOILING_SATURATION_XI_MIN, hi)
      ?? this.nearJunctionRoot(residual, AQUEOUS_DIAGRAM.BOILING_SATURATION_XI_MIN, hi);
    if (root === undefined) {
      return SolutionPrediction.refused(
        'No saturation-at-boiling root; the solution crystallises before it boils',
      );
    }
    if (this.usesConde(solute)) return this.activityBoiling.ready(solute, root, '1');
    return AqueousSle.ready(solute, root, '1');
  }

  boilingTemperature(
    solute: string,
    massFraction: number,
    pressurePa: number,
  ): number | undefined {
    if (this.useDiagramBoiling(solute, pressurePa)) {
      return AqueousSle.boilingK(solute, massFraction);
    }
    if (!this.usesConde(solute) && this.atmospheric(pressurePa)) {
      return undefined;
    }
    return this.activityBoiling.temperature(solute, massFraction, pressurePa);
  }

  window(query: SolutionPropertyQuery): SolutionWindowState {
    const boiling = this.boilingTemperature(query.solute, query.massFraction, query.pressurePa);
    if (boiling !== undefined && query.temperatureK > boiling + AQUEOUS_DIAGRAM.WINDOW_T_SLACK_K) {
      return { inside: false, reason: 'Temperature is above the boiling point of this composition' };
    }
    if (this.usesConde(query.solute)) return this.conde.window(query);
    return AqueousSle.window(query.solute, query.massFraction, query.temperatureK);
  }

  /**
   * Homogeneous-liquid temperature span at fixed salt, mass fraction and pressure.
   * Tmax is the boiling point. Tmin is the lowest T still inside the window.
   */
  liquidSpan(
    solute: string,
    massFraction: number,
    pressurePa: number,
  ): SolutionLiquidSpan {
    const Tmax_K = this.boilingTemperature(solute, massFraction, pressurePa) ?? null;
    if (Tmax_K == null) return { Tmin_K: null, Tmax_K: null };
    const inside = (temperatureK: number) =>
      this.window({ solute, massFraction, temperatureK, pressurePa }).inside;
    if (!inside(Tmax_K)) return { Tmin_K: null, Tmax_K };
    let lo: number = AQUEOUS_DIAGRAM.LIQUID_SPAN_T_MIN_K;
    let hi: number = Tmax_K;
    if (inside(lo)) return { Tmin_K: lo, Tmax_K };
    for (let i = 0; i < AQUEOUS_DIAGRAM.LIQUID_SPAN_SEARCH_STEPS; i += 1) {
      const mid = 0.5 * (lo + hi);
      if (inside(mid)) hi = mid;
      else lo = mid;
    }
    return { Tmin_K: hi, Tmax_K };
  }

  usesConde(solute: string): boolean {
    return (CONDE_SOLUTE.FORMULAS as readonly string[]).includes(solute);
  }

  private saturationValue(solute: string, temperatureK: number): number | undefined {
    if (this.usesConde(solute)) return this.conde.saturationValue(solute, temperatureK);
    return AqueousSle.saturation(solute, temperatureK);
  }

  private useDiagramBoiling(solute: string, pressurePa: number): boolean {
    return !this.usesConde(solute) && this.atmospheric(pressurePa) && AqueousSle.boilingReady(solute);
  }

  private atmospheric(pressurePa: number): boolean {
    return Math.abs(pressurePa - AQUEOUS_DIAGRAM.ATMOSPHERIC_PRESSURE_PA)
      <= AQUEOUS_DIAGRAM.ATMOSPHERIC_TOLERANCE_PA;
  }

  private boilingRefusal(solute: string, pressurePa: number): string {
    if (!this.usesConde(solute) && this.atmospheric(pressurePa)) {
      if (!AqueousDiagramStore.isConfirmed(solute)) {
        return 'No confirmed aqueous-phase diagram for this salt';
      }
      if (!AqueousSle.boilingReady(solute)) return 'Confirmed diagram has no boiling branch';
      return 'Mass fraction is outside the drawn boiling span';
    }
    return 'No boiling root inside the registered water-pressure range';
  }

  private freezeOutRefusal(solute: string): string {
    const system = AqueousDiagramStore.load(solute);
    if (system && solute === 'MgCl2') {
      return 'Ice-limb evaluation is refused until the confirmed diagram is repaired';
    }
    return 'No freeze-out root on the ice limb at this temperature';
  }

  /**
   * Digitized boiling and solubility limbs may meet within the join tolerance
   * without a residual sign change. Accept the closest finite sample then.
   */
  private nearJunctionRoot(f: (x: number) => number, lo: number, hi: number): number | undefined {
    const steps = AQUEOUS_DIAGRAM.SIGN_SAMPLES;
    const match = AQUEOUS_DIAGRAM.JOIN_WT_TOL / AQUEOUS_DIAGRAM.WT_PERCENT_PER_FRACTION;
    let bestX: number | undefined;
    let bestAbs = Number.POSITIVE_INFINITY;
    for (let i = 0; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      const y = f(x);
      if (!Number.isFinite(y)) continue;
      const abs = Math.abs(y);
      if (abs < bestAbs) {
        bestAbs = abs;
        bestX = x;
      }
    }
    return bestX !== undefined && bestAbs <= match ? bestX : undefined;
  }

  private signChangeRoot(f: (x: number) => number, lo: number, hi: number): number | undefined {
    const steps = AQUEOUS_DIAGRAM.SIGN_SAMPLES;
    let previousX = lo;
    let previousY = f(lo);
    for (let i = 1; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      const y = f(x);
      if (Number.isFinite(previousY) && Number.isFinite(y) && previousY * y < 0) {
        return brentq(f, previousX, x, AQUEOUS_DIAGRAM.ROOT_TOL).root;
      }
      if (Number.isFinite(y) && y === 0) return x;
      previousX = x;
      previousY = y;
    }
    return undefined;
  }
}
