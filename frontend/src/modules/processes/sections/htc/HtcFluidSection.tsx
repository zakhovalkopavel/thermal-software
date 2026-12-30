import { useMemo } from 'react';
import { Checkbox, FormControlLabel, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { GasCompositionInput } from '@/shared/ui/calc';
import { CompoundAutocomplete, useGasList } from '../../../materials';
import type { CompoundSelection } from '../../../materials';
import { HTC_BOILING_CURVE } from './constants/htc-boiling-curve.constants';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { useHtcDataFluids } from './hooks/useHtcDataFluids';
import { HtcFluidizedRange } from './HtcFluidizedRange';
import { HtcNumberFieldGrid } from './HtcNumberFieldGrid';
import { useSolutionSalts } from './hooks/useSolutionHtc';
import { htcUsesLiquid } from './mappers/htc-uses-liquid.mapper';
import { htcUsesNamedGas } from './mappers/htc-uses-named-gas.mapper';
import { switchHtcFluidMode } from './mappers/switch-htc-fluid-mode.mapper';
import { htcDataLiquidOption } from './mappers/htc-data-liquid-option.mapper';
import { htcHasBoilingData } from './mappers/htc-has-boiling-data.mapper';
import { switchHtcFluidizedFluid } from './mappers/switch-htc-fluidized-fluid.mapper';
import type { FluidMode } from './types/fluid-mode.type';
import type { FluidizedBedLimits } from './types/fluidized-bed-limits.type';
import type { FluidizedFluid } from './types/fluidized-fluid.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcFieldKey } from './types/htc-field-key.type';
import type { HtcUnits } from './types/htc-units.type';

export function HtcFluidSection({
  draft,
  units,
  bedLimits,
  bedLimitsError,
  onDraft,
}: {
  draft: HtcDraft;
  units: HtcUnits;
  bedLimits: FluidizedBedLimits | undefined;
  bedLimitsError: Error | null;
  onDraft: (next: HtcDraft) => void;
}) {
  const gasList = useGasList();
  const salts = useSolutionSalts();
  const measured = useHtcDataFluids();
  const measuredLiquids = useMemo(() => (measured.data ?? []).filter(htcHasBoilingData).map(htcDataLiquidOption), [measured.data]);
  const gasSpecies = (gasList.data ?? []).filter((gas) => gas.formula !== null).map((gas) => gas.key);
  const patch = (next: Partial<HtcDraft>) => onDraft({ ...draft, ...next });
  const setValue = (key: HtcFieldKey, value: number | null) =>
    onDraft({ ...draft, values: { ...draft.values, [key]: value } });
  const mediumFields = draft.fluidMode === 'solution'
    ? HTC_FIELDS.solutionMedium
    : draft.fluidMode === 'fluidized'
      ? HTC_FIELDS.fluidizedMedium
      : HTC_FIELDS.medium;
  const namedGas = htcUsesNamedGas(draft);
  const liquid = htcUsesLiquid(draft);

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
        <ToggleButton value="fluidized">Fluidized bed</ToggleButton>
      </ToggleButtonGroup>
      {draft.fluidMode === 'fluidized' && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={draft.fluidizedFluid}
          onChange={(_, fluid: FluidizedFluid | null) => {
            if (!fluid) return;
            onDraft(switchHtcFluidizedFluid(draft, fluid));
          }}
        >
          <ToggleButton value="named">Gas</ToggleButton>
          <ToggleButton value="liquid">Liquid</ToggleButton>
        </ToggleButtonGroup>
      )}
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
      ) : namedGas ? (
        <TextField select size="small" fullWidth label="Gas" value={gasSpecies.includes(draft.fluid) ? draft.fluid : ''} onChange={(event) => patch({ fluid: event.target.value })}>
          {gasSpecies.map((key) => (
            <MenuItem key={key} value={key}>
              {key}
            </MenuItem>
          ))}
        </TextField>
      ) : draft.fluidMode === 'mixture' ? (
        <GasCompositionInput value={draft.composition} onChange={(composition) => patch({ composition })} species={gasSpecies} />
      ) : liquid ? (
        <CompoundAutocomplete
          label="Liquid"
          value={draft.liquidCompound}
          includeRegistry={false}
          gasesOnly={false}
          liquidsOnly
          suggestions={measuredLiquids}
          suggestionsLabel={HTC_BOILING_CURVE.suggestedGroup}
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
      ) : null}
      <HtcNumberFieldGrid fields={mediumFields} values={draft.values} onChange={setValue} units={units} columns={3} />
      {draft.fluidMode === 'fluidized' && (
        <HtcFluidizedRange
          velocity_m_s={draft.values.w_m_s}
          limits={bedLimits}
          error={bedLimitsError}
          onVelocity={(velocity) => setValue('w_m_s', velocity)}
        />
      )}
    </Stack>
  );
}
