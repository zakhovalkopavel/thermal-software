import { useMemo, useState } from 'react';
import { Alert, Box, Checkbox, FormControlLabel, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CalculateButton, CalculatorPage, GasCompositionInput, ResultPanel } from '@/shared/ui/calc';
import { CompoundAutocomplete, useGasList } from '../../../materials';
import type { CompoundSelection } from '../../../materials';
import { AdvancedFields } from '../../components/AdvancedFields';
import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import { HtcResults } from './HtcResults';
import { SolutionHtcResults } from './SolutionHtcResults';
import { CONDENSATION_GEOMETRIES } from './constants/condensation-geometries.constants';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HTC_UI } from './constants/htc-ui.constants';
import { useCorrelations } from './hooks/useCorrelations';
import { useDimensionless } from './hooks/useDimensionless';
import { useSolutionHtc, useSolutionSalts } from './hooks/useSolutionHtc';
import { useFlowGeometries } from './hooks/useFlowGeometries';
import { useFlowModes } from './hooks/useFlowModes';
import { toValidityText } from './mappers/correlation-validity-text.mapper';
import { toDimensionFieldSpecs } from './mappers/dimension-field-specs.mapper';
import { toDimensionlessInput } from './mappers/dimensionless-request.mapper';
import { toSolutionHtcRequest } from './mappers/solution-htc-request.mapper';
import type { SolutionHtcRequest } from './types/solution-htc-request.type';
import type { CondensationFilmKey } from './types/condensation-film-key.type';
import type { DimensionlessInput } from './types/dimensionless-input.type';
import type { FluidMode } from './types/fluid-mode.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcFieldKey } from './types/htc-field-key.type';
import { SECTION_INFO_PATHS } from '@/modules/cms/constants/section-info-paths.constants';

export function HtcCalculator() {
  const geometries = useFlowGeometries();
  const correlations = useCorrelations();
  const flowModes = useFlowModes();
  const gasList = useGasList();
  const salts = useSolutionSalts();
  const [draft, setDraft] = useState<HtcDraft>(HTC_DEFAULTS.draft);
  const [input, setInput] = useState<DimensionlessInput | null>(null);
  const [solutionInput, setSolutionInput] = useState<SolutionHtcRequest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const htc = useDimensionless(input);
  const solutionHtc = useSolutionHtc(solutionInput);
  const solutionMode = draft.fluidMode === 'solution';

  const geometry = geometries.data?.find((item) => item.key === draft.geometry);
  const condensationGeometry = (CONDENSATION_GEOMETRIES as readonly string[]).includes(draft.geometry);
  const dimensionFields = useMemo(() => (geometry ? toDimensionFieldSpecs(geometry) : []), [geometry]);
  const gasSpecies = useMemo(() => (gasList.data ?? []).filter((gas) => gas.formula !== null).map((gas) => gas.key), [gasList.data]);
  const correlationList = useMemo(() => correlations.data ?? [], [correlations.data]);
  const applicable = useMemo(() => correlationList.filter((item) => item.geometry.includes(draft.geometry)), [correlationList, draft.geometry]);
  const preferred = applicable.find((item) => item.name === draft.preferredCorrelation);
  const mainFields = condensationGeometry
    ? HTC_FIELDS.condensationMain
    : solutionMode
      ? HTC_FIELDS.solutionMain
      : HTC_FIELDS.main;

  const patch = (next: Partial<HtcDraft>) => setDraft((previous) => ({ ...previous, ...next }));
  const setValue = (key: HtcFieldKey, value: number | null) => setDraft((previous) => ({ ...previous, values: { ...previous.values, [key]: value } }));
  const setFilm = (key: CondensationFilmKey, value: number | null) =>
    setDraft((previous) => ({ ...previous, condensation: { ...previous.condensation, [key]: value } }));
  const setDimension = (key: string, value: number | null) => setDraft((previous) => ({ ...previous, dims: { ...previous.dims, [key]: value } }));
  const selectGeometry = (key: string) =>
    setDraft((previous) => ({
      ...previous,
      geometry: key,
      preferredCorrelation: correlationList.some((item) => item.name === previous.preferredCorrelation && item.geometry.includes(key))
        ? previous.preferredCorrelation
        : '',
    }));

  const calculate = () => {
    if (!geometry) return;
    try {
      if (draft.fluidMode === 'solution') {
        setSolutionInput(toSolutionHtcRequest(draft, geometry));
        setInput(null);
      } else {
        setInput(toDimensionlessInput(draft, geometry));
        setSolutionInput(null);
      }
      setFormError(null);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  return (
    <CalculatorPage
      infoPath={SECTION_INFO_PATHS.htc}
      inputs={
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            event.preventDefault();
            calculate();
          }}
        >
          {geometries.error && <Alert severity="error">Geometries could not be loaded: {geometries.error.message}</Alert>}
          <TextField
            select
            size="small"
            fullWidth
            label="Geometry"
            value={geometry ? draft.geometry : ''}
            onChange={(event) => selectGeometry(event.target.value)}
            helperText={geometry?.key}
          >
            {(geometries.data ?? []).map((item) => (
              <MenuItem key={item.key} value={item.key}>
                {item.description}
              </MenuItem>
            ))}
          </TextField>
          {geometry && dimensionFields.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              This geometry needs no dimensions.
            </Typography>
          )}
          {dimensionFields.length > 0 && <NumberFieldGrid fields={dimensionFields} values={draft.dims} onChange={setDimension} />}
          <Stack spacing={1}>
            <Typography variant="subtitle2">Fluid</Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={draft.fluidMode}
              onChange={(_, mode: FluidMode | null) => {
                if (!mode) return;
                if (mode === 'solution') {
                  setDraft((previous) => ({
                    ...previous,
                    fluidMode: mode,
                    geometry: 'vertical_plate',
                    dims: { ...previous.dims, b: previous.dims.b ?? HTC_UI.solutionPlateHeight_m },
                    values: {
                      ...previous.values,
                      T_fluid_K: HTC_UI.solutionBath_K,
                      T_surface_K: HTC_UI.solutionSurface_K,
                      w_m_s: 0,
                    },
                  }));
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
                        ? { source: 'compound', id: selection.id, label: selection.label }
                        : null,
                  })
                }
              />
            )}
          </Stack>
          <NumberFieldGrid fields={mainFields} values={draft.values} onChange={setValue} columns={3} />
          {condensationGeometry && (
            <Typography variant="body2" color="text.secondary">
              Water film properties auto-resolve from T_sat and pressure when the fluid is water; other fluids need film overrides below.
            </Typography>
          )}
          <TextField
            select
            size="small"
            fullWidth
            label="Preferred correlation"
            value={preferred ? draft.preferredCorrelation : ''}
            onChange={(event) => patch({ preferredCorrelation: event.target.value })}
            helperText={preferred ? `Valid for ${toValidityText(preferred) || 'any range listed by the backend'}` : 'Auto: the backend picks the best valid correlation'}
          >
            <MenuItem value="">Auto</MenuItem>
            {applicable.map((item) => (
              <MenuItem key={item.name} value={item.name}>
                {item.name}
                {toValidityText(item) && (
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    {toValidityText(item)}
                  </Typography>
                )}
              </MenuItem>
            ))}
          </TextField>
          <AdvancedFields>
            <Stack spacing={2}>
              <NumberFieldGrid fields={HTC_FIELDS.advanced} values={draft.values} onChange={setValue} />
              {condensationGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Condensation film overrides</Typography>
                  <NumberFieldGrid fields={HTC_FIELDS.condensationFilm} values={draft.condensation} onChange={setFilm} />
                </Stack>
              )}
              <TextField
                select
                size="small"
                fullWidth
                label="Force regime"
                value={draft.forceRegime}
                onChange={(event) => patch({ forceRegime: event.target.value })}
              >
                <MenuItem value="">Auto-detect</MenuItem>
                {(flowModes.data ?? []).map((mode) => (
                  <MenuItem key={mode.key} value={mode.key}>
                    {mode.key} — {mode.description}
                  </MenuItem>
                ))}
              </TextField>
              <FormControlLabel
                control={<Checkbox checked={draft.isHeating} onChange={(event) => patch({ isHeating: event.target.checked })} />}
                label="Fluid is heated by the surface"
              />
              <FormControlLabel
                control={<Checkbox checked={draft.compareAll} onChange={(event) => patch({ compareAll: event.target.checked })} />}
                label="Compare all applicable correlations"
              />
            </Stack>
          </AdvancedFields>
          {formError && <Alert severity="warning">{formError}</Alert>}
          <Box>
            <CalculateButton loading={solutionMode ? solutionHtc.isFetching : htc.isFetching} disabled={!geometry} />
          </Box>
        </Stack>
      }
      results={
        <ResultPanel
          loading={solutionMode ? solutionHtc.isLoading : htc.isLoading}
          error={solutionMode ? solutionHtc.error : htc.error}
          hasResult={solutionMode ? Boolean(solutionHtc.data && solutionInput) : Boolean(htc.data && input)}
        >
          {solutionMode && solutionHtc.data && solutionInput && (
            <SolutionHtcResults request={solutionInput} result={solutionHtc.data} />
          )}
          {!solutionMode && htc.data && input && (
            <HtcResults input={input} result={htc.data} correlations={correlationList} />
          )}
        </ResultPanel>
      }
    />
  );
}
