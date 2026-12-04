import { useEffect, useMemo } from 'react';
import { Autocomplete, Box, TextField, Typography, createFilterOptions } from '@mui/material';
import { filterDiffusivityPickerOptions } from '../mappers/filter-diffusivity-picker-options.mapper';
import { filterLambdaPickerOptions } from '../mappers/filter-lambda-picker-options.mapper';
import { useMaterialPickerOptions } from '../hooks/useMaterialPickerOptions';
import type { MaterialPickerOption } from '../types/material-picker-option.type';
import type { MaterialPickerProps } from '../types/material-picker-props.type';

const filterOptions = createFilterOptions<MaterialPickerOption>({
  stringify: (option) => `${option.label} ${option.id} ${option.groupLabel}`,
});

export function MaterialPicker({
  kinds,
  categories,
  excludeIds = [],
  value,
  onChange,
  label = 'Material',
  size = 'small',
  disabled,
  requireThermalConductivity = false,
  requireComputableDiffusivity = false,
  lambdaAtTemperature_K = null,
}: MaterialPickerProps) {
  const { options, isLoading, error } = useMaterialPickerOptions(kinds, categories);
  const filtered = useMemo(() => {
    let base = options;
    if (requireComputableDiffusivity) {
      base = filterDiffusivityPickerOptions(base, lambdaAtTemperature_K);
    } else if (requireThermalConductivity) {
      base = filterLambdaPickerOptions(base);
    }
    return base.filter((option) => !excludeIds.includes(option.id));
  }, [
    options,
    excludeIds,
    requireThermalConductivity,
    requireComputableDiffusivity,
    lambdaAtTemperature_K,
  ]);

  const selected = value
    ? (filtered.find((option) => option.kind === value.kind && option.id === value.materialId) ?? null)
    : null;

  useEffect(() => {
    if (value && selected === null && !isLoading) onChange(null);
  }, [value, selected, isLoading, onChange]);

  return (
    <Autocomplete
      size={size}
      options={filtered}
      value={selected}
      loading={isLoading}
      disabled={disabled}
      groupBy={(option) => option.groupLabel}
      getOptionLabel={(option) => option.label}
      filterOptions={filterOptions}
      isOptionEqualToValue={(option, current) => option.kind === current.kind && option.id === current.id}
      onChange={(_, option) => onChange(option ? { kind: option.kind, materialId: option.id } : null)}
      renderOption={({ key, ...props }, option) => (
        <Box component="li" key={`${option.kind}:${option.id}`} {...props}>
          <Box>
            <Typography variant="body2">{option.label}</Typography>
            <Typography variant="caption" color="text.secondary">
              {option.id}
            </Typography>
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          error={Boolean(error)}
          helperText={error ? 'Catalogue could not be loaded' : undefined}
        />
      )}
    />
  );
}
