import { RefKey } from '../../../common/thermal/enum/ref-key.enum';
import { HeatTreatmentConfidence } from '../../heat-treatment/enums/heat-treatment-confidence.enum';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { AqueousPhaseSystem } from '../types/aqueous-phase-system.type';
import { SolutionWindowState } from '../types/solution-window-state.type';
import { AqueousCurve } from './aqueous-curve';
import { AqueousDiagramStore } from './aqueous-diagram-store';
import { AqueousFreezingPath } from './aqueous-freezing-path';
import { SolutionPrediction } from './solution-prediction';

/** Diagram boiling, freeze-out, salt saturation, and window checks. */
export class AqueousSle {
  static boilingK(solute: string, massFraction: number): number | undefined {
    const system = AqueousDiagramStore.load(solute);
    if (!system || !AqueousFreezingPath.boilingReady(system)) return undefined;
    const temperatureC = AqueousFreezingPath.boilingTemperatureC(
      system,
      AqueousCurve.wtPercent(massFraction),
    );
    return temperatureC === undefined ? undefined : AqueousCurve.kelvin(temperatureC);
  }

  static saturation(solute: string, temperatureK: number): number | undefined {
    const system = AqueousDiagramStore.load(solute);
    if (!system) return undefined;
    const eutecticC = AqueousFreezingPath.eutecticTemperatureC(system);
    const saltEndC = AqueousFreezingPath.saltRichEndC(system);
    const temperatureC = AqueousCurve.celsius(temperatureK);
    if (eutecticC === undefined || saltEndC === undefined) return undefined;
    if (temperatureC + AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C < eutecticC) return undefined;
    if (temperatureC - AQUEOUS_DIAGRAM.JOIN_T_TOL_C > saltEndC) return undefined;
    let best: number | undefined;
    let bestT = Number.NEGATIVE_INFINITY;
    for (const branch of AqueousFreezingPath.usableSaltBranches(system)) {
      const wt = AqueousCurve.wtAtTemperature(branch, temperatureC);
      if (wt === undefined) continue;
      const branchT = AqueousCurve.temperatureAtWt(branch, wt) ?? temperatureC;
      if (best === undefined || branchT > bestT) {
        best = wt;
        bestT = branchT;
      }
    }
    return best === undefined ? undefined : AqueousCurve.massFraction(best);
  }

  static freezeOut(solute: string, temperatureK: number): number | undefined {
    const system = AqueousDiagramStore.load(solute);
    if (!system || !AqueousFreezingPath.iceReady(system)) return undefined;
    const ice = AqueousFreezingPath.iceBranch(system);
    const eutecticC = AqueousFreezingPath.eutecticTemperatureC(system);
    const iceMinC = AqueousFreezingPath.iceMinimumC(system);
    const temperatureC = AqueousCurve.celsius(temperatureK);
    if (!ice || eutecticC === undefined || iceMinC === undefined) return undefined;
    const iceStartC = AqueousCurve.startPoint(ice)?.[1];
    if (iceStartC === undefined) return undefined;
    if (temperatureC > iceStartC + AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C) return undefined;
    if (temperatureC + AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C < eutecticC) return undefined;
    if (temperatureC < iceMinC - AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C) return undefined;
    const wt = AqueousCurve.wtAtTemperature(ice, temperatureC);
    return wt === undefined ? undefined : AqueousCurve.massFraction(wt);
  }

  static window(
    solute: string,
    massFraction: number,
    temperatureK: number,
  ): SolutionWindowState {
    const system = AqueousDiagramStore.load(solute);
    if (!system) return { inside: true };
    const wt = AqueousCurve.wtPercent(massFraction);
    const freezingC = AqueousFreezingPath.freezingTemperatureC(system, wt);
    if (freezingC !== undefined) {
      const freezingK = AqueousCurve.kelvin(freezingC);
      if (temperatureK + AQUEOUS_DIAGRAM.WINDOW_T_SLACK_K < freezingK) {
        return { inside: false, reason: 'Temperature is below the freezing curve of this composition' };
      }
    } else if (AqueousSle.unreadyIceBlocksWindow(system, wt, temperatureK)) {
      return {
        inside: false,
        reason: solute === 'MgCl2'
          ? 'MgCl2 ice-limb evaluation is refused until the confirmed file is repaired'
          : 'Ice-limb evaluation is refused for this confirmed diagram',
      };
    }
    const sat = AqueousSle.saturation(solute, temperatureK);
    if (sat !== undefined && massFraction > sat + AQUEOUS_DIAGRAM.WINDOW_W_SLACK) {
      return { inside: false, reason: 'Mass fraction is above the salt-saturation limit' };
    }
    return { inside: true };
  }

  static ready(solute: string, value: number, unit: string): PropertyPrediction {
    const system = AqueousDiagramStore.load(solute);
    const page = system?.source?.printedPage ?? system?.liquidusSource?.printedPage;
    const figure = system?.source?.figure ?? system?.liquidusSource?.figure;
    return SolutionPrediction.ready(value, unit, {
      ref: RefKey.RussianPhaseEquilibriaHandbook,
      page,
      confidence: HeatTreatmentConfidence.Fitted,
      message: figure ? `figure=${figure}` : undefined,
    });
  }

  static boilingReady(solute: string): boolean {
    const system = AqueousDiagramStore.load(solute);
    return Boolean(system && AqueousFreezingPath.boilingReady(system));
  }

  static boilingMassFractionMax(solute: string): number | undefined {
    const system = AqueousDiagramStore.load(solute);
    if (!system) return undefined;
    let maxWt: number | undefined;
    for (const branch of AqueousFreezingPath.boilingBranches(system)) {
      const span = AqueousCurve.wtSpan(branch);
      if (!span) continue;
      maxWt = maxWt === undefined ? span.max : Math.max(maxWt, span.max);
    }
    return maxWt === undefined ? undefined : AqueousCurve.massFraction(maxWt);
  }

  /**
   * An unready ice limb leaves freeze-out unknown. That blocks the window
   * only at or below the ice-melting axis, on compositions left of the
   * usable salt span. Above that axis the salt-saturation check still applies.
   */
  private static unreadyIceBlocksWindow(
    system: AqueousPhaseSystem,
    wtPercent: number,
    temperatureK: number,
  ): boolean {
    if (AqueousFreezingPath.iceReady(system)) return false;
    if (AqueousCurve.celsius(temperatureK) > AQUEOUS_DIAGRAM.ICE_AXIS_T_TOL_C) {
      return false;
    }
    const saltStart = AqueousFreezingPath.usableSaltBranches(system)[0];
    const startWt = saltStart ? AqueousCurve.startPoint(saltStart)?.[0] : undefined;
    return startWt !== undefined && wtPercent + AQUEOUS_DIAGRAM.JOIN_WT_TOL < startWt;
  }
}
