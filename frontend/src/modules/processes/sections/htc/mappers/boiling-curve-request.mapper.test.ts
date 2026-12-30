import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import { toBoilingCurveRequest } from './boiling-curve-request.mapper';

const draft: HtcDraft = {
  ...HTC_DEFAULTS.draft,
  fluidMode: 'liquid',
  liquidCompound: { source: 'compound', id: 'water', label: 'water', formula: 'H2O', displayFormula: 'H2O', cas: null },
  values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15 },
};

describe('toBoilingCurveRequest', () => {
  it('uses the form values', () => {
    expect(toBoilingCurveRequest(draft)).toEqual({
      compoundId: 'water', P_Pa: 101325, T_fluid_K: 293.15, wallCompoundId: 'aisi_304',
    });
  });

  it('uses the pressure, bath and wall of a test', () => {
    expect(toBoilingCurveRequest(draft, {
      key: 'k', label: '', P_Pa: 3e5, subcooling_K: 0, wallCompoundId: 'nickel', oxidized: true, diameter_m: 0.014, points: 1,
    })).toEqual({
      compoundId: 'water', P_Pa: 3e5, bathSubcooling_K: 0, wallCompoundId: 'nickel', wallOxidized: true, diameter_m: 0.014,
    });
  });

  it('doubles the radius of a horizontal cylinder', () => {
    expect(toBoilingCurveRequest({ ...draft, geometry: 'horizontal_cylinder', dims: { a: 0.01 } })?.diameter_m).toBe(0.02);
  });

  it('gives nothing for a gas or an unset bath temperature', () => {
    expect(toBoilingCurveRequest(HTC_DEFAULTS.draft)).toBeNull();
    expect(toBoilingCurveRequest({ ...draft, values: { ...draft.values, T_fluid_K: null } })).toBeNull();
  });
});
