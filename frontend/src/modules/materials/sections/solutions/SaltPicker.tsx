import { Autocomplete, TextField } from '@mui/material';
import type { SaltPickerProps } from './types/salt-picker-props.type';
import type { SolutionSaltSummary } from './types/solution-salt-summary.type';

export function SaltPicker({ salts, value, excludeFormulas, onChange, label }: SaltPickerProps) {
  const options = salts.filter((salt) => salt.formula === value || !excludeFormulas.includes(salt.formula));
  const selected = options.find((salt) => salt.formula === value) ?? null;
  return (
    <Autocomplete
      size="small"
      options={options}
      value={selected}
      onChange={(_, next: SolutionSaltSummary | null) => onChange(next?.formula ?? null)}
      getOptionLabel={(option) => `${option.formula} — ${option.name}`}
      isOptionEqualToValue={(option, current) => option.formula === current.formula}
      renderInput={(params) => <TextField {...params} label={label} />}
    />
  );
}
