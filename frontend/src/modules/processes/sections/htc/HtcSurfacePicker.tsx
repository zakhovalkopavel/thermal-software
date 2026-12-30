import { Autocomplete, Box, TextField, Typography, createFilterOptions } from '@mui/material';
import type { HtcSurfaceOption } from './types/htc-surface-option.type';

const filterOptions = createFilterOptions<HtcSurfaceOption>({
  stringify: (option) => option.search,
});

/** Searchable surface list: type to filter the 21 HTC walls, then pick. */
export function HtcSurfacePicker({
  options,
  kind,
  materialId,
  loading,
  onChange,
}: {
  options: HtcSurfaceOption[];
  kind: '' | 'metal' | 'refractory';
  materialId: string;
  loading: boolean;
  onChange: (next: { kind: '' | 'metal' | 'refractory'; materialId: string }) => void;
}) {
  const selected = kind && materialId
    ? (options.find((option) => option.kind === kind && option.id === materialId) ?? null)
    : null;

  return (
    <Autocomplete
      size="small"
      options={options}
      value={selected}
      loading={loading}
      groupBy={(option) => option.groupLabel}
      getOptionLabel={(option) => option.label}
      filterOptions={filterOptions}
      isOptionEqualToValue={(option, current) => option.kind === current.kind && option.id === current.id}
      onChange={(_, option) => onChange(option
        ? { kind: option.kind, materialId: option.id }
        : { kind: '', materialId: '' })}
      renderOption={(props, option) => (
        <Box component="li" {...props} key={`${option.kind}:${option.id}`}>
          <Typography variant="body2">{option.label}</Typography>
        </Box>
      )}
      renderInput={(params) => <TextField {...params} label="Surface material" />}
    />
  );
}
