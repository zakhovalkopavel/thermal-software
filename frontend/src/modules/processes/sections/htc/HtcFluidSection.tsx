import { Checkbox, FormControlLabel, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { GasCompositionInput } from '@/shared/ui/calc';
import { CompoundAutocomplete, useGasList } from '../../../materials';
import type { CompoundSelection } from '../../../materials';
import { HTC_UI } from './constants/htc-ui.constants';
import { useSolutionSalts } from './hooks/useSolutionHtc';
import { applyHtcRegime } from './mappers/htc-regime-draft.mapper';
import type { FluidMode } from './types/fluid-mode.type';
import type { HtcDraft } from './types/htc-draft.type';

export function HtcFluidSection({
  draft,
  onDraft,
}: {
  draft: HtcDraft;
  onDraft: (next: HtcDraft) => void;
}) {
  const gasList = useGasList();
  const salts = useSolutionSalts();
  const gasSpecies = (gasList.data ?? []).filter((gas) => gas.formula !== null).map((gas) => gas.key);
  const patch = (next: Partial<HtcDraft>) => onDraft({ ...draft, ...next });

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Fluid</Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={draft.fluidMode}
        onChange={(_, mode: FluidMode | null) => {
          if (!mode) return;
          if (mode === 'solution') {
            onDraft(
              applyHtcRegime(
                {
                  ...draft,
                  fluidMode: mode,
                  geometry: 'vertical_plate',
                  dims: { ...draft.dims, b: draft.dims.b ?? HTC_UI.solutionPlateHeight_m },
                  values: {
                    ...draft.values,
                    T_fluid_K: HTC_UI.solutionBath_K,
                    T_surface_K: HTC_UI.solutionSurface_K,
                    w_m_s: 0,
                  },
                },
                draft.regime === 'nucleate' ? 'nucleate' : 'convection',
              ),
            );
            return;
          }
          if (draft.regime === 'nucleate' || draft.regime === 'film' || draft.regime === 'condensation') {
            if (mode === 'liquid') {
              onDraft(applyHtcRegime({ ...draft, fluidMode: 'liquid' }, draft.regime));
              return;
            }
            onDraft({ ...applyHtcRegime(draft, 'convection'), fluidMode: mode });
            return;
          }
          patch({ fluidMode: mode });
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
          <FormControlLabel
            control={
              <Checkbox
                checked={draft.partEnabled}
                onChange={(event) => patch({ partEnabled: event.target.checked })}
              />
            }
            label="Kobasko nucleate-boiling duration"
          />
          {draft.partEnabled && (
            <>
              <TextField
                select
                size="small"
                fullWidth
                label="Part shape"
                value={draft.partShape}
                onChange={(event) => patch({ partShape: event.target.value })}
              >
                {HTC_UI.solutionPartShapes.map((shape) => (
                  <MenuItem key={shape.value} value={shape.value}>
                    {shape.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                type="number"
                label="Part thickness D"
                value={draft.partThicknessM ?? ''}
                onChange={(event) =>
                  patch({ partThicknessM: event.target.value === '' ? null : Number(event.target.value) })
                }
                helperText="m; cylinder diameter"
              />
              <TextField
                size="small"
                type="number"
                label="Part diffusivity a"
                value={draft.partDiffusivityM2s ?? ''}
                onChange={(event) =>
                  patch({
                    partDiffusivityM2s: event.target.value === '' ? null : Number(event.target.value),
                  })
                }
                helperText="m²/s"
              />
              <TextField
                size="small"
                type="number"
                label="Part conductivity λ"
                value={draft.partConductivityWmK ?? ''}
                onChange={(event) =>
                  patch({
                    partConductivityWmK: event.target.value === '' ? null : Number(event.target.value),
                  })
                }
                helperText="W/(m·K), needed for Bi"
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
    </Stack>
  );
}
