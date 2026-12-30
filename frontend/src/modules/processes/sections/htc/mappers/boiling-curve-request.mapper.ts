import { HTC_BOILING_CURVE } from '../constants/htc-boiling-curve.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { BoilingCurveRequest } from '../types/boiling-curve-request.type';
import type { HtcCurveCondition } from '../types/htc-curve-condition.type';
import type { HtcDraft } from '../types/htc-draft.type';

/** Boiling-curve request at a test condition, or at the form values when no condition is given. */
export function toBoilingCurveRequest(draft: HtcDraft, condition?: HtcCurveCondition): BoilingCurveRequest | null {
  if (draft.fluidMode !== 'liquid' || !draft.liquidCompound) return null;
  const compoundId = draft.liquidCompound.id;
  const formWall = draft.surfaceMaterialKind === 'metal' ? draft.surfaceMaterial : '';
  if (condition) {
    const wallCompoundId = condition.wallCompoundId ?? formWall;
    return {
      compoundId,
      P_Pa: condition.P_Pa,
      bathSubcooling_K: condition.subcooling_K,
      ...(wallCompoundId ? { wallCompoundId } : {}),
      ...(condition.oxidized ? { wallOxidized: true } : {}),
      ...(condition.diameter_m ? { diameter_m: condition.diameter_m } : {}),
    };
  }
  if (draft.values.T_fluid_K === null) return null;
  // Cylinder dimension `a` is the radius.
  const radius = HTC_BOILING_CURVE.cylinderGeometries.includes(draft.geometry) ? draft.dims.a : null;
  return {
    compoundId,
    P_Pa: draft.values.P_Pa ?? HTC_UI.defaultPressurePa,
    T_fluid_K: draft.values.T_fluid_K,
    ...(formWall ? { wallCompoundId: formWall } : {}),
    ...(draft.surfaceFactorGamma !== null ? { surfaceFactorGamma: draft.surfaceFactorGamma } : {}),
    ...(radius ? { diameter_m: 2 * radius } : {}),
  };
}
