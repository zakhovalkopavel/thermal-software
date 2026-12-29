import { withoutNulls } from '@/shared/utils/without-nulls';
import { HTC_REGIME } from '../constants/htc-regime.constants';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { HtcDraft } from '../types/htc-draft.type';

/** Keep the object shape on a nucleate pack so the hint can evaluate α_conv. */
export function htcKobaskoCalculationInput(
  input: DimensionlessInput,
  draft: HtcDraft,
): DimensionlessInput {
  if (input.geometry !== HTC_REGIME.nucleateGeometry || draft.geometry === HTC_REGIME.nucleateGeometry) {
    return input;
  }
  const objectDimensions = withoutNulls(draft.dims) as Record<string, number>;
  return {
    ...input,
    kobasko: {
      ...input.kobasko,
      objectGeometry: draft.geometry,
      ...(Object.keys(objectDimensions).length > 0 ? { objectDimensions } : {}),
    },
  };
}
