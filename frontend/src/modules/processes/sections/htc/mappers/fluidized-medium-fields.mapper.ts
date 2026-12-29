import { formatValue } from '@/shared/ui/calc';
import type { NumberFieldSpec } from '../../../types/number-field-spec.type';
import { HTC_FIELDS } from '../constants/htc-fields.constants';
import type { FluidizedBedLimits } from '../types/fluidized-bed-limits.type';
import type { HtcFieldKey } from '../types/htc-field-key.type';

/** Fluidized-bed medium fields; the velocity field names the allowed range once it is known. */
export function fluidizedMediumFields(limits: FluidizedBedLimits | undefined): NumberFieldSpec<HtcFieldKey>[] {
  if (!limits) return HTC_FIELDS.fluidizedMedium;
  const helperText = `Fluidized from ${formatValue(limits.U_mf_m_s)} to ${formatValue(limits.U_t_m_s)} m/s`;
  return HTC_FIELDS.fluidizedMedium.map((field) => (field.key === 'w_m_s' ? { ...field, helperText } : field));
}
