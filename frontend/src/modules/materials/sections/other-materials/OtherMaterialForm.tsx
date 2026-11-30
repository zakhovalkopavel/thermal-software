import { Alert, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CalculateButton, NumberField } from '@/shared/ui/calc';
import { CompoundAutocomplete } from '../../components/CompoundAutocomplete';
import { TemperatureSweepFields } from '../../components/TemperatureSweepFields';
import type { MaterialPhase } from '../../types/material-phase.type';
import type { OtherMaterialFormProps } from './types/other-material-form-props.type';

const PHASES: ReadonlyArray<{ value: MaterialPhase; label: string }> = [
  { value: 'gas', label: 'Gas' },
  { value: 'liquid', label: 'Liquid' },
  { value: 'solid', label: 'Solid' },
];

export function OtherMaterialForm({
  selection,
  onSelectionChange,
  sweep,
  onSweepChange,
  pressure_atm,
  onPressureChange,
  phase,
  onPhaseChange,
  gasCapable,
  liquidCapable,
  solidCapable,
  boundsChecked,
  boundsHint,
  onCalculate,
  loading,
  formError,
}: OtherMaterialFormProps) {
  const canCalculate = gasCapable || liquidCapable || solidCapable;
  const capableCount = Number(gasCapable) + Number(liquidCapable) + Number(solidCapable);
  const needsPressure = phase === 'gas' || phase === 'liquid';
  const showPhaseToggle = Boolean(selection) && capableCount >= 1;
  const showConditions = canCalculate;

  return (
    <Stack
      component="form"
      spacing={2}
      onSubmit={(event) => {
        event.preventDefault();
        onCalculate();
      }}
    >
      <CompoundAutocomplete
        label="Compound"
        value={selection}
        onChange={onSelectionChange}
        includeRegistry={false}
        gasesOnly={false}
      />
      {selection?.source === 'compound' && (
        <Typography variant="body2" color="text.secondary">
          Catalogue search covers organic and inorganic compounds. Gas and liquid use the fluid APIs;
          solid uses the separate solid property endpoints (Cp, optional λ).
        </Typography>
      )}
      {selection && boundsChecked && !canCalculate && (
        <Alert severity="info">
          No gas, liquid or solid thermo for this compound yet — identity only.
        </Alert>
      )}
      {showPhaseToggle && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={phase}
          onChange={(_, next: MaterialPhase | null) => next && onPhaseChange(next)}
        >
          {PHASES.map((entry) => {
            const enabled =
              (entry.value === 'gas' && gasCapable)
              || (entry.value === 'liquid' && liquidCapable)
              || (entry.value === 'solid' && solidCapable);
            return (
              <ToggleButton key={entry.value} value={entry.value} disabled={!enabled}>
                {entry.label}
              </ToggleButton>
            );
          })}
        </ToggleButtonGroup>
      )}
      {showConditions && (
        <>
          {needsPressure && (
            <NumberField
              label="Pressure"
              unit="atm"
              value={pressure_atm}
              onChange={onPressureChange}
              min={0.1}
              max={300}
              helperText={boundsHint ?? undefined}
            />
          )}
          {!needsPressure && boundsHint && (
            <Typography variant="body2" color="text.secondary">
              {boundsHint}
            </Typography>
          )}
          <TemperatureSweepFields value={sweep} onChange={onSweepChange} />
        </>
      )}
      {formError && <Alert severity="warning">{formError}</Alert>}
      <CalculateButton
        loading={loading}
        disabled={!selection || (needsPressure && canCalculate && pressure_atm === null)}
      />
    </Stack>
  );
}
