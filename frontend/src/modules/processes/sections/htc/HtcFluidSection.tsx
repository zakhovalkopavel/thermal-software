import { Checkbox, FormControlLabel, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { GasCompositionInput } from '@/shared/ui/calc';
import { CompoundAutocomplete, useGasList } from '../../../materials';
import type { CompoundSelection } from '../../../materials';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HtcNumberFieldGrid } from './HtcNumberFieldGrid';
import { useSolutionSalts } from './hooks/useSolutionHtc';
import { switchHtcFluidMode } from './mappers/switch-htc-fluid-mode.mapper';
import type { FluidMode } from './types/fluid-mode.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcFieldKey } from './types/htc-field-key.type';
import type { HtcUnits } from './types/htc-units.type';

export function HtcFluidSection({
  draft,
  units,
  onDraft,
}: {
  draft: HtcDraft;
  units: HtcUnits;
  onDraft: (next: HtcDraft) => void;
}) {
  const gasList = useGasList();
  const salts = useSolutionSalts();
  const gasSpecies = (gasList.data ?? []).filter((gas) => gas.formula !== null).map((gas) => gas.key);
  const patch = (next: Partial<HtcDraft>) => onDraft({ ...draft, ...next });
  const setValue = (key: HtcFieldKey, value: number | null) =>
    onDraft({ ...draft, values: { ...draft.values, [key]: value } });
  const mediumFields = draft.fluidMode === 'solution' ? HTC_FIELDS.solutionMedium : HTC_FIELDS.medium;

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Medium</Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={draft.fluidMode}
        onChange={(_, mode: FluidMode | null) => {
          if (!mode) return;
          onDraft(switchHtcFluidMode(draft, mode, units.temperature));
        }}
      >
        <ToggleButton value="named">Single gas</ToggleButton>
        <ToggleButton value="mixture">Mixture</ToggleButton>
        <ToggleButton value="liquid">Liquid</ToggleButton>
        <ToggleButton value="solution">Solution</ToggleButton>
      </ToggleButtonGroup>
      {draft.fluidMode === 'solution' ? (
        <Stack spacing={1}>
          <TextField
            select
            size="small"
            fullWidth
            label="Salt"
            value={draft.solutionSolute}
            onChange={(event) => patch({ solutionSolute: event.target.value })}
          >
            {(salts.data ?? []).map((salt) => (
              <MenuItem key={salt.formula} value={salt.formula}>
                {salt.formula} — {salt.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            type="number"
            label="Mass percent"
            value={draft.solutionMassPercent ?? ''}
            onChange={(event) =>
              patch({ solutionMassPercent: event.target.value === '' ? null : Number(event.target.value) })
            }
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={draft.comparisonEnabled}
                onChange={(event) => patch({ comparisonEnabled: event.target.checked })}
              />
            }
            label="Compare a second solution"
          />
          {draft.comparisonEnabled && (
            <>
              <TextField
                select
                size="small"
                fullWidth
                label="Comparison salt"
                value={draft.comparisonSolute}
                onChange={(event) => patch({ comparisonSolute: event.target.value })}
              >
                {(salts.data ?? []).map((salt) => (
                  <MenuItem key={salt.formula} value={salt.formula}>
                    {salt.formula} — {salt.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                type="number"
                label="Comparison mass percent"
                value={draft.comparisonMassPercent ?? ''}
                onChange={(event) =>
                  patch({
                    comparisonMassPercent: event.target.value === '' ? null : Number(event.target.value),
                  })
                }
              />
            </>
          )}
        </Stack>
      ) : draft.fluidMode === 'named' ? (
        <TextField select size="small" fullWidth label="Gas" value={gasSpecies.includes(draft.fluid) ? draft.fluid : ''} onChange={(event) => patch({ fluid: event.target.value })}>
          {gasSpecies.map((key) => (
            <MenuItem key={key} value={key}>
              {key}
            </MenuItem>
          ))}
        </TextField>
      ) : draft.fluidMode === 'mixture' ? (
        <GasCompositionInput value={draft.composition} onChange={(composition) => patch({ composition })} species={gasSpecies} />
      ) : (
        <CompoundAutocomplete
          label="Liquid"
          value={draft.liquidCompound}
          includeRegistry={false}
          gasesOnly={false}
          liquidsOnly
          onChange={(selection: CompoundSelection | null) =>
            patch({
              liquidCompound:
                selection?.source === 'compound'
                  ? {
                      source: 'compound',
                      id: selection.id,
                      label: selection.label,
                      formula: selection.formula,
                      displayFormula: selection.displayFormula,
                      cas: selection.cas,
                      className: selection.className,
                      group: selection.group,
                    }
                  : null,
            })
          }
        />
      )}
      <HtcNumberFieldGrid fields={mediumFields} values={draft.values} onChange={setValue} units={units} columns={3} />
    </Stack>
  );
}
