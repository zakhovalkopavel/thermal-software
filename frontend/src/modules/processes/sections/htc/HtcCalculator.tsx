import { useMemo, useState } from 'react';
import { Alert, Box, Checkbox, FormControlLabel, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { CalculateButton, CalculatorPage, ResultPanel } from '@/shared/ui/calc';
import { AdvancedFields } from '../../components/AdvancedFields';
import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import { HtcFluidSection } from './HtcFluidSection';
import { HtcRegimeSwitch } from './HtcRegimeSwitch';
import { HtcWallFields } from './HtcWallFields';
import { HtcResults } from './HtcResults';
import { SolutionHtcResults } from './SolutionHtcResults';
import { CONDENSATION_GEOMETRIES } from './constants/condensation-geometries.constants';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HTC_REGIME } from './constants/htc-regime.constants';
import { useCorrelations } from './hooks/useCorrelations';
import { useDimensionless } from './hooks/useDimensionless';
import { useSolutionHtc } from './hooks/useSolutionHtc';
import { useFlowGeometries } from './hooks/useFlowGeometries';
import { useFlowModes } from './hooks/useFlowModes';
import { toValidityText } from './mappers/correlation-validity-text.mapper';
import { toDimensionFieldSpecs } from './mappers/dimension-field-specs.mapper';
import { toDimensionlessInput } from './mappers/dimensionless-request.mapper';
import { applyHtcRegime } from './mappers/htc-regime-draft.mapper';
import { defaultHtcGeometryDims } from './mappers/htc-geometry-dims.mapper';
import { toSolutionHtcRequest } from './mappers/solution-htc-request.mapper';
import type { SolutionHtcRequest } from './types/solution-htc-request.type';
import type { CondensationFilmKey } from './types/condensation-film-key.type';
import type { DimensionlessInput } from './types/dimensionless-input.type';
import type { FilmBoilingKey } from './types/film-boiling-key.type';
import type { FlowBoilingKey } from './types/flow-boiling-key.type';
import type { FluidizedBedKey } from './types/fluidized-bed-key.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcFieldKey } from './types/htc-field-key.type';
import type { HtcRegime } from './types/htc-regime.type';
import type { PoolBoilingKey } from './types/pool-boiling-key.type';
import { SECTION_INFO_PATHS } from '@/modules/cms/constants/section-info-paths.constants';

export function HtcCalculator() {
  const geometries = useFlowGeometries();
  const correlations = useCorrelations();
  const flowModes = useFlowModes();
  const [draft, setDraft] = useState<HtcDraft>(HTC_DEFAULTS.draft);
  const [input, setInput] = useState<DimensionlessInput | null>(null);
  const [solutionInput, setSolutionInput] = useState<SolutionHtcRequest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const htc = useDimensionless(input);
  const solutionHtc = useSolutionHtc(solutionInput);
  const solutionMode = draft.fluidMode === 'solution';

  const geometry = geometries.data?.find((item) => item.key === draft.geometry);
  const condensationGeometry = (CONDENSATION_GEOMETRIES as readonly string[]).includes(draft.geometry);
  const poolGeometry = draft.geometry === HTC_REGIME.nucleateGeometry;
  const filmGeometry = (HTC_REGIME.filmGeometries as readonly string[]).includes(draft.geometry);
  const flowBoilingGeometry = draft.geometry === HTC_REGIME.flowBoilingGeometry;
  const fluidizedGeometry = draft.geometry === HTC_REGIME.fluidizedGeometry;
  const dimensionFields = useMemo(() => (geometry ? toDimensionFieldSpecs(geometry) : []), [geometry]);
  const correlationList = useMemo(() => correlations.data ?? [], [correlations.data]);
  const applicable = useMemo(() => correlationList.filter((item) => item.geometry.includes(draft.geometry)), [correlationList, draft.geometry]);
  const preferred = applicable.find((item) => item.name === draft.preferredCorrelation);
  const mainFields = condensationGeometry
    ? HTC_FIELDS.condensationMain
    : poolGeometry || filmGeometry
      ? HTC_FIELDS.boilingMain
      : flowBoilingGeometry
        ? HTC_FIELDS.flowBoilingMain
        : solutionMode
          ? HTC_FIELDS.solutionMain
          : HTC_FIELDS.main;

  const patch = (next: Partial<HtcDraft>) => setDraft((previous) => ({ ...previous, ...next }));
  const setValue = (key: HtcFieldKey, value: number | null) => setDraft((previous) => ({ ...previous, values: { ...previous.values, [key]: value } }));
  const setFilm = (key: CondensationFilmKey, value: number | null) =>
    setDraft((previous) => ({ ...previous, condensation: { ...previous.condensation, [key]: value } }));
  const setPool = (key: PoolBoilingKey, value: number | null) =>
    setDraft((previous) => ({ ...previous, poolBoiling: { ...previous.poolBoiling, [key]: value } }));
  const setFilmBoil = (key: FilmBoilingKey, value: number | null) =>
    setDraft((previous) => ({ ...previous, filmBoiling: { ...previous.filmBoiling, [key]: value } }));
  const setFlowBoil = (key: FlowBoilingKey, value: number | null) =>
    setDraft((previous) => ({ ...previous, flowBoiling: { ...previous.flowBoiling, [key]: value } }));
  const setFluidized = (key: FluidizedBedKey, value: number | null) =>
    setDraft((previous) => ({ ...previous, fluidizedBed: { ...previous.fluidizedBed, [key]: value } }));
  const setDimension = (key: string, value: number | null) => setDraft((previous) => ({ ...previous, dims: { ...previous.dims, [key]: value } }));
  const selectGeometry = (key: string) =>
    setDraft((previous) => ({
      ...previous,
      geometry: key,
      dims: defaultHtcGeometryDims(key, previous.dims),
      fluidMode:
        key.startsWith('condensation_') || key === 'flow_boiling_in_tube'
          ? 'liquid'
          : key === 'fluidized_bed'
            ? 'named'
            : previous.fluidMode,
      liquidCompound:
        key.startsWith('condensation_') || key === 'flow_boiling_in_tube'
          ? previous.liquidCompound ?? {
              source: 'compound',
              id: 'water',
              label: 'water',
              formula: 'H2O',
              displayFormula: 'H2O',
              cas: null,
            }
          : previous.liquidCompound,
      values:
        key === 'flow_boiling_in_tube'
          ? { ...previous.values, T_fluid_K: previous.values.T_fluid_K ?? 373.15, w_m_s: previous.values.w_m_s ?? 0 }
          : key === 'fluidized_bed'
            ? {
                ...previous.values,
                T_fluid_K: 300,
                w_m_s: previous.values.w_m_s && previous.values.w_m_s > 0.05 ? previous.values.w_m_s : 0.2,
              }
            : previous.values,
      preferredCorrelation: correlationList.some((item) => item.name === previous.preferredCorrelation && item.geometry.includes(key))
        ? previous.preferredCorrelation
        : '',
    }));
  const selectRegime = (regime: HtcRegime) => setDraft((previous) => applyHtcRegime(previous, regime));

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
          <HtcRegimeSwitch
            regime={solutionMode && draft.regime !== 'nucleate' ? 'convection' : draft.regime}
            geometry={draft.geometry}
            geometries={geometries.data ?? []}
            solutionMode={solutionMode}
            onRegime={selectRegime}
            onGeometry={selectGeometry}
          />
          {geometry && dimensionFields.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              This geometry needs no dimensions.
            </Typography>
          )}
          {dimensionFields.length > 0 && <NumberFieldGrid fields={dimensionFields} values={draft.dims} onChange={setDimension} />}
          <HtcWallFields
            geometry={draft.geometry}
            wallCondition={draft.wallCondition}
            heatedWall={draft.heatedWall}
            onWall={(wallCondition) => patch({ wallCondition })}
            onHeated={(heatedWall) => patch({ heatedWall })}
          />
          <HtcFluidSection draft={draft} onDraft={setDraft} />
          <NumberFieldGrid fields={mainFields} values={draft.values} onChange={setValue} columns={3} />
          {condensationGeometry && (
            <Typography variant="body2" color="text.secondary">
              Water film properties auto-resolve from T_sat and pressure when the fluid is water; other fluids need film overrides below.
            </Typography>
          )}
          {(poolGeometry || filmGeometry || flowBoilingGeometry) && (
            <Typography variant="body2" color="text.secondary">
              Water boiling properties auto-resolve from T_sat and pressure when the fluid is water; other fluids need overrides below.
            </Typography>
          )}
          {flowBoilingGeometry && (
            <NumberFieldGrid fields={HTC_FIELDS.flowBoiling} values={draft.flowBoiling} onChange={setFlowBoil} />
          )}
          {fluidizedGeometry && (
            <NumberFieldGrid fields={HTC_FIELDS.fluidizedBed} values={draft.fluidizedBed} onChange={setFluidized} />
          )}
          {!solutionMode && (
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
          )}
          <AdvancedFields>
            <Stack spacing={2}>
              <NumberFieldGrid fields={HTC_FIELDS.advanced} values={draft.values} onChange={setValue} />
              {condensationGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Condensation film overrides</Typography>
                  <NumberFieldGrid fields={HTC_FIELDS.condensationFilm} values={draft.condensation} onChange={setFilm} />
                </Stack>
              )}
              {poolGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Pool-boiling overrides</Typography>
                  <NumberFieldGrid fields={HTC_FIELDS.poolBoiling} values={draft.poolBoiling} onChange={setPool} />
                  <FormControlLabel
                    control={<Checkbox checked={draft.copperCylinder} onChange={(event) => patch({ copperCylinder: event.target.checked })} />}
                    label="Cooper: horizontal copper cylinder (C = 95)"
                  />
                </Stack>
              )}
              {filmGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Film-boiling overrides</Typography>
                  <NumberFieldGrid fields={HTC_FIELDS.filmBoiling} values={draft.filmBoiling} onChange={setFilmBoil} />
                </Stack>
              )}
              {flowBoilingGeometry && (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={draft.flowBoilingHorizontal}
                      onChange={(event) => patch({ flowBoilingHorizontal: event.target.checked })}
                    />
                  }
                  label="Horizontal tube"
                />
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
