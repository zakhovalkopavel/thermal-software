import { Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { NumberField } from '@/shared/ui/calc';
import { TEMPERATURE_SWEEP } from '../constants/temperature-sweep.constants';
import { convertTemperatureSweepBoundary } from '../mappers/convert-temperature-sweep-unit.mapper';
import { toTemperatureSweepStatus } from '../mappers/temperature-sweep-status.mapper';
import type { TemperatureSweep } from '../types/temperature-sweep.type';
import type { TemperatureSweepFieldsProps } from '../types/temperature-sweep-fields-props.type';

export function TemperatureSweepFields({
  value,
  onChange,
  maxPoints = TEMPERATURE_SWEEP.maxPoints,
  allowUnitChange = true,
}: TemperatureSweepFieldsProps) {
  const unitLabel = value.unit === 'C' ? '°C' : 'K';
  const set = (patch: Partial<TemperatureSweep>) => onChange({ ...value, ...patch });

  const changeUnit = (unit: TemperatureSweep['unit'] | null) => {
    if (!unit || unit === value.unit) return;
    onChange({
      ...value,
      unit,
      value: convertTemperatureSweepBoundary(value.value, value.unit, unit),
      from: convertTemperatureSweepBoundary(value.from, value.unit, unit),
      to: convertTemperatureSweepBoundary(value.to, value.unit, unit),
    });
  };

  const status = toTemperatureSweepStatus(value, maxPoints);

  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <ToggleButtonGroup size="small" exclusive value={value.mode} onChange={(_, mode) => mode && set({ mode })}>
          <ToggleButton value="single">Single T</ToggleButton>
          <ToggleButton value="range">Range</ToggleButton>
        </ToggleButtonGroup>
        {allowUnitChange && (
          <ToggleButtonGroup size="small" exclusive value={value.unit} onChange={(_, unit) => changeUnit(unit)}>
            <ToggleButton value="C">°C</ToggleButton>
            <ToggleButton value="K">K</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Stack>
      {value.mode === 'single' ? (
        <NumberField label="Temperature" unit={unitLabel} value={value.value} onChange={(next) => set({ value: next })} />
      ) : (
        <Stack spacing={1}>
          <Stack direction="row" spacing={1}>
            <NumberField label="From" unit={unitLabel} value={value.from} onChange={(next) => set({ from: next })} />
            <NumberField label="To" unit={unitLabel} value={value.to} onChange={(next) => set({ to: next })} />
          </Stack>
          <NumberField label="Step" unit={unitLabel} value={value.step} min={0} onChange={(next) => set({ step: next })} />
        </Stack>
      )}
      {status && (
        <Typography
          variant="caption"
          color={status.severity === 'error' ? 'error' : status.severity === 'warning' ? 'warning.main' : 'text.secondary'}
        >
          {status.text}
        </Typography>
      )}
    </Stack>
  );
}
