import type { MaterialPickerOption } from '../types/material-picker-option.type';

/**
 * Keep materials that can compute a = λ/(ρ·Cp) (standard ρ and Cp exist)
 * and whose published λ window covers `lambdaAtTemperature_K` when set.
 */
export function filterDiffusivityPickerOptions(
  options: MaterialPickerOption[],
  lambdaAtTemperature_K?: number | null,
): MaterialPickerOption[] {
  return options.filter((option) => {
    if (option.canComputeDiffusivity !== true) return false;
    if (lambdaAtTemperature_K == null || !Number.isFinite(lambdaAtTemperature_K)) return true;
    const range = option.lambdaRange_K;
    if (!range) return false;
    return lambdaAtTemperature_K >= range.min && lambdaAtTemperature_K <= range.max;
  });
}
