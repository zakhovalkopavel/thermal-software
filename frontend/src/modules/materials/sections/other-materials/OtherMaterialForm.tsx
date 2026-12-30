import { Alert, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { PressureUnitSwitch } from '@/shared/settings';
import { CalculateButton, QuantityField } from '@/shared/ui/calc';
import { useQuantityUnits } from '@/shared/units';
import { CompoundAutocomplete } from '../../components/CompoundAutocomplete';
import { TemperatureSweepFields } from '../../components/TemperatureSweepFields';
import type { MaterialPhase } from '../../types/material-phase.type';
import { MATERIAL_PHASES } from './constants/material-phases.constants';
import { OTHER_MATERIALS_UI } from './constants/other-materials-ui.constants';
import { toPhaseBoundsHint } from './mappers/phase-bounds-hint.mapper';
import type { OtherMaterialFormProps } from './types/other-material-form-props.type';

export function OtherMaterialForm({
  selection,
  onSelectionChange,
  sweep,
  onSweepChange,
  pressure_Pa,
  onPressureChange,
  phase,
  onPhaseChange,
  phases,
  onCalculate,
  loading,
  formError,
}: OtherMaterialFormProps) {
  const units = useQuantityUnits();
  const canCalculate = phases.calculable.includes(phase);
  const needsPressure = phase !== 'solid';
  const boundsHint = toPhaseBoundsHint(phase, phases.bounds[phase], units);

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
      {phases.checked && phases.selectable.length === 0 && (
        <Alert severity="info">No gas, liquid or solid properties are published for this compound.</Alert>
      )}
      {phases.selectable.length > 0 && (
        <ToggleButtonGroup
          exclusive
          size="small"
          aria-label="State"
          value={phase}
          onChange={(_, next: MaterialPhase | null) => next && onPhaseChange(next)}
        >
          {MATERIAL_PHASES.map(({ value, label }) => (
            <ToggleButton key={value} value={value} disabled={!phases.selectable.includes(value)}>
              {label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
      {canCalculate && (
        <>
          {needsPressure && (
            <Stack spacing={1}>
              <PressureUnitSwitch />
              <QuantityField
                label="Pressure"
                quantity="pressure"
                value={pressure_Pa}
                onChange={onPressureChange}
                min={OTHER_MATERIALS_UI.minPressure_Pa}
                max={OTHER_MATERIALS_UI.maxPressure_Pa}
              />
            </Stack>
          )}
          {boundsHint && (
            <Typography variant="body2" color="text.secondary">
              {boundsHint}
            </Typography>
          )}
          <TemperatureSweepFields value={sweep} onChange={onSweepChange} />
        </>
      )}
      {formError && <Alert severity="warning">{formError}</Alert>}
      {(canCalculate || !phases.checked) && (
        <CalculateButton loading={loading} disabled={!canCalculate || (needsPressure && pressure_Pa === null)} />
      )}
    </Stack>
  );
}
