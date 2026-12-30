import { useMemo, useState } from 'react';
import { Alert, Box, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';
import { CalculateButton, CalculatorPage, ResultPanel } from '@/shared/ui/calc';
import { AdvancedFields } from '../../components/AdvancedFields';
import { HtcBoilingCurvePanel } from './HtcBoilingCurvePanel';
import { HtcCorrelationSection } from './HtcCorrelationSection';
import { HtcFluidSection } from './HtcFluidSection';
import { HtcGeometrySection } from './HtcGeometrySection';
import { HtcNumberFieldGrid } from './HtcNumberFieldGrid';
import { HtcParticleSection } from './HtcParticleSection';
import { HtcSatSymbol } from './HtcSatSymbol';
import { HtcResults } from './HtcResults';
import { HtcSurfaceSection } from './HtcSurfaceSection';
import { HtcUnitSwitch } from './HtcUnitSwitch';
import { SolutionHtcResults } from './SolutionHtcResults';
import { CONDENSATION_GEOMETRIES } from './constants/condensation-geometries.constants';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HTC_REGIME } from './constants/htc-regime.constants';
import { HTC_UI } from './constants/htc-ui.constants';
import { useCorrelations } from './hooks/useCorrelations';
import { useFluidizedBedLimits } from './hooks/useFluidizedBedLimits';
import { useDimensionless } from './hooks/useDimensionless';
import { useHtcLiquidTemperature } from './hooks/useHtcLiquidTemperature';
import { useHtcParticleSolid } from './hooks/useHtcParticleSolid';
import { useHtcSurfaceSolid } from './hooks/useHtcSurfaceSolid';
import { useHtcRegimeHint } from './hooks/useHtcRegimeHint';
import { useHtcSolutionTemperature } from './hooks/useHtcSolutionTemperature';
import { useSolutionHtc } from './hooks/useSolutionHtc';
import { useFlowGeometries } from './hooks/useFlowGeometries';
import { useFlowModes } from './hooks/useFlowModes';
import { convertHtcDraftTemperatureUnit } from './mappers/convert-htc-draft-temperature-unit.mapper';
import { toDimensionlessInput } from './mappers/dimensionless-request.mapper';
import { fluidizedVelocity } from './mappers/fluidized-velocity.mapper';
import { htcCalculationDraft } from './mappers/htc-calculation-draft.mapper';
import { htcCalculationGeometry } from './mappers/htc-calculation-geometry.mapper';
import { htcCalculationGeometryKey } from './mappers/htc-calculation-geometry-key.mapper';
import { htcCorrelationGeometryKey } from './mappers/htc-calculation-geometry-key.mapper';
import { htcKobaskoCalculationInput } from './mappers/htc-kobasko-calculation-input.mapper';
import { htcUsesLiquid } from './mappers/htc-uses-liquid.mapper';
import { htcRegimeDriversChanged } from './mappers/htc-regime-drivers.mapper';
import { applyHtcRegime } from './mappers/htc-regime-draft.mapper';
import { preselectHtcRegime } from './mappers/preselect-htc-regime.mapper';
import { toSolutionHtcRequest } from './mappers/solution-htc-request.mapper';
import type { SolutionHtcRequest } from './types/solution-htc-request.type';
import type { CondensationFilmKey } from './types/condensation-film-key.type';
import type { DimensionlessInput } from './types/dimensionless-input.type';
import type { FilmBoilingKey } from './types/film-boiling-key.type';
import type { FlowBoilingKey } from './types/flow-boiling-key.type';
import type { FluidizedBedKey } from './types/fluidized-bed-key.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcFieldKey } from './types/htc-field-key.type';
import type { HtcPressureUnit } from './types/htc-pressure-unit.type';
import type { HtcRegime } from './types/htc-regime.type';
import type { HtcTemperatureUnit } from './types/htc-temperature-unit.type';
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
  const [regimeManual, setRegimeManual] = useState(false);
  const [temperatureUnit, setTemperatureUnit] = useState<HtcTemperatureUnit>(HTC_UI.defaultTemperatureUnit);
  const [pressureUnit, setPressureUnit] = useState<HtcPressureUnit>(HTC_UI.defaultPressureUnit);
  const units = { temperature: temperatureUnit, pressure: pressureUnit };
  const htc = useDimensionless(input);
  const solutionHtc = useSolutionHtc(solutionInput);
  const geometry = geometries.data?.find((item) => item.key === draft.geometry);
  const predictedHint = useHtcRegimeHint(draft, geometry, true);
  const predictedRegime = predictedHint?.regime ?? null;
  const formDraft = regimeManual || !predictedRegime ? draft : preselectHtcRegime(draft, predictedRegime);
  const solutionMode = formDraft.fluidMode === 'solution';
  const geometryForForm = geometries.data?.find((item) => item.key === formDraft.geometry) ?? geometry;
  const bedLimits = useFluidizedBedLimits(formDraft, geometryForForm);
  const calculationKey = htcCalculationGeometryKey(formDraft);
  const correlationKey = htcCorrelationGeometryKey(formDraft);
  const condensationGeometry = (CONDENSATION_GEOMETRIES as readonly string[]).includes(calculationKey);
  const poolGeometry = calculationKey === HTC_REGIME.nucleateGeometry;
  const filmGeometry = (HTC_REGIME.filmGeometries as readonly string[]).includes(calculationKey);
  const flowBoilingGeometry = formDraft.geometry === HTC_REGIME.flowBoilingGeometry;
  const fluidizedGeometry = formDraft.fluidMode === 'fluidized';
  const correlationList = useMemo(() => correlations.data ?? [], [correlations.data]);
  const applicable = useMemo(
    () => correlationList.filter((item) => item.geometry.includes(correlationKey)),
    [correlationList, correlationKey],
  );
  const surfaceTempFields = condensationGeometry || poolGeometry || filmGeometry
    ? HTC_FIELDS.surfaceTemperature.map((field) => ({ ...field, required: true }))
    : HTC_FIELDS.surfaceTemperature;

  const updateDraft = (next: HtcDraft) => {
    if (htcRegimeDriversChanged(formDraft, next)) setRegimeManual(false);
    setFormError(null);
    setDraft(next);
  };
  const liquidState = useHtcLiquidTemperature(formDraft, updateDraft, temperatureUnit);
  const solutionState = useHtcSolutionTemperature(formDraft, updateDraft, temperatureUnit);
  const particleState = useHtcParticleSolid(formDraft);
  const surfaceState = useHtcSurfaceSolid(formDraft);
  const liquidStateError = liquidState.error ?? solutionState.error ?? particleState.error ?? surfaceState.error;
  const liquidWindow = htcUsesLiquid(formDraft) ? liquidState.window : null;
  const patch = (next: Partial<HtcDraft>) => updateDraft({ ...formDraft, ...next });
  const setValue = (key: HtcFieldKey, value: number | null) =>
    updateDraft({ ...formDraft, values: { ...formDraft.values, [key]: value } });
  const setFilm = (key: CondensationFilmKey, value: number | null) =>
    setDraft({ ...formDraft, condensation: { ...formDraft.condensation, [key]: value } });
  const setPool = (key: PoolBoilingKey, value: number | null) =>
    setDraft({ ...formDraft, poolBoiling: { ...formDraft.poolBoiling, [key]: value } });
  const setFilmBoil = (key: FilmBoilingKey, value: number | null) =>
    setDraft({ ...formDraft, filmBoiling: { ...formDraft.filmBoiling, [key]: value } });
  const setFlowBoil = (key: FlowBoilingKey, value: number | null) =>
    setDraft({ ...formDraft, flowBoiling: { ...formDraft.flowBoiling, [key]: value } });
  const setFluidized = (key: FluidizedBedKey, value: number | null) =>
    setDraft({ ...formDraft, fluidizedBed: { ...formDraft.fluidizedBed, [key]: value } });
  const switchTemperatureUnit = (unit: HtcTemperatureUnit) => {
    setTemperatureUnit(unit);
    setDraft(convertHtcDraftTemperatureUnit(formDraft, unit));
  };

  const calculate = () => {
    if (!geometryForForm) return;
    try {
      if (liquidStateError) throw new Error(liquidStateError);
      if (bedLimits.error) throw new Error(bedLimits.error.message);
      const w_m_s = fluidizedVelocity(formDraft.values.w_m_s, bedLimits.limits);
      const calculated = { ...formDraft, values: { ...formDraft.values, w_m_s } };
      if (formDraft.fluidMode === 'solution') {
        setSolutionInput(toSolutionHtcRequest(formDraft, geometryForForm));
        setInput(null);
      } else {
        setInput(
          htcKobaskoCalculationInput(
            toDimensionlessInput(
              htcCalculationDraft(calculated),
              htcCalculationGeometry(formDraft, geometryForForm, geometries.data ?? []),
            ),
            formDraft,
          ),
        );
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
          <HtcUnitSwitch
            temperatureUnit={temperatureUnit}
            pressureUnit={pressureUnit}
            onTemperatureUnit={switchTemperatureUnit}
            onPressureUnit={setPressureUnit}
          />
          <HtcFluidSection
            draft={formDraft}
            units={units}
            bedLimits={bedLimits.limits}
            bedLimitsError={bedLimits.error}
            onDraft={updateDraft}
          />
          {fluidizedGeometry ? (
            <HtcParticleSection
              draft={formDraft}
              onDraft={updateDraft}
            />
          ) : (
            <HtcGeometrySection draft={formDraft} geometries={geometries.data ?? []} onDraft={setDraft} />
          )}
          <HtcSurfaceSection draft={formDraft} geometry={geometryForForm} units={units} onDraft={setDraft} />
          <Stack spacing={1}>
            <Typography variant="subtitle2">Surface temperature</Typography>
            <HtcNumberFieldGrid fields={surfaceTempFields} values={formDraft.values} onChange={setValue} units={units} columns={3} />
          </Stack>
          {condensationGeometry && (
            <Typography variant="body2" color="text.secondary">
              Water film properties auto-resolve from <HtcSatSymbol /> and pressure when the fluid is water; other fluids need film overrides below.
            </Typography>
          )}
          {(poolGeometry || filmGeometry || flowBoilingGeometry) && (
            <Typography variant="body2" color="text.secondary">
              Water boiling properties auto-resolve from <HtcSatSymbol /> and pressure when the fluid is water; other fluids need overrides below.
            </Typography>
          )}
          {flowBoilingGeometry && (
            <HtcNumberFieldGrid fields={HTC_FIELDS.flowBoiling} values={formDraft.flowBoiling} onChange={setFlowBoil} units={units} />
          )}
          <HtcCorrelationSection
            draft={formDraft}
            applicable={applicable}
            ranked={
              solutionMode
                ? solutionHtc.data?.correlations
                : htc.data && input
                  ? htc.data.correlations
                  : undefined
            }
            flowModes={flowModes.data ?? []}
            solutionMode={solutionMode}
            onDraft={setDraft}
            onApplyHint={(regime: HtcRegime) => {
              setRegimeManual(true);
              setDraft(applyHtcRegime(formDraft, regime, temperatureUnit));
            }}
          />
          <AdvancedFields>
            <Stack spacing={2}>
              <HtcNumberFieldGrid fields={HTC_FIELDS.advanced} values={formDraft.values} onChange={setValue} units={units} />
              {fluidizedGeometry && !htcUsesLiquid(formDraft) && (
                <HtcNumberFieldGrid fields={HTC_FIELDS.fluidizedBed} values={formDraft.fluidizedBed} onChange={setFluidized} units={units} columns={1} />
              )}
              {condensationGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Condensation film overrides</Typography>
                  <HtcNumberFieldGrid fields={HTC_FIELDS.condensationFilm} values={formDraft.condensation} onChange={setFilm} units={units} />
                </Stack>
              )}
              {poolGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Pool-boiling overrides</Typography>
                  <HtcNumberFieldGrid
                    fields={HTC_FIELDS.poolBoiling.filter((field) => field.key !== 'Ra_um' && field.key !== 'Rp_um')}
                    values={formDraft.poolBoiling}
                    onChange={setPool}
                    units={units}
                  />
                  <FormControlLabel
                    control={<Checkbox checked={formDraft.copperCylinder} onChange={(event) => patch({ copperCylinder: event.target.checked })} />}
                    label="Cooper: horizontal copper cylinder (C = 95)"
                  />
                </Stack>
              )}
              {filmGeometry && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Film-boiling overrides</Typography>
                  <HtcNumberFieldGrid fields={HTC_FIELDS.filmBoiling} values={formDraft.filmBoiling} onChange={setFilmBoil} units={units} />
                </Stack>
              )}
              {flowBoilingGeometry && (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formDraft.flowBoilingHorizontal}
                      onChange={(event) => patch({ flowBoilingHorizontal: event.target.checked })}
                    />
                  }
                  label="Horizontal tube"
                />
              )}
              <FormControlLabel
                control={<Checkbox checked={formDraft.isHeating} onChange={(event) => patch({ isHeating: event.target.checked })} />}
                label="Fluid is heated by the surface"
              />
            </Stack>
          </AdvancedFields>
          {liquidStateError && <Alert severity="error">{liquidStateError}</Alert>}
          {formError && <Alert severity="warning">{formError}</Alert>}
          <Box>
            <CalculateButton loading={solutionMode ? solutionHtc.isFetching : htc.isFetching} disabled={!geometryForForm || bedLimits.pending} />
          </Box>
        </Stack>
      }
      results={
        <Stack spacing={2}>
          <ResultPanel
            loading={solutionMode ? solutionHtc.isLoading : htc.isLoading}
            error={solutionMode ? solutionHtc.error : htc.error}
            hasResult={solutionMode ? Boolean(solutionHtc.data && solutionInput) : Boolean(htc.data && input)}
          >
            {solutionMode && solutionHtc.data && solutionInput && (
              <SolutionHtcResults
                request={solutionInput}
                result={solutionHtc.data}
                units={units}
                correlations={correlationList}
              />
            )}
            {!solutionMode && htc.data && input && (
              <HtcResults
                input={input}
                result={htc.data}
                correlations={correlationList}
                units={units}
                liquidWindow={liquidWindow}
              />
            )}
          </ResultPanel>
          {formDraft.fluidMode === 'liquid' && formDraft.liquidCompound && (
            <HtcBoilingCurvePanel
              key={formDraft.liquidCompound.id}
              draft={formDraft}
              temperatureUnit={temperatureUnit}
              hint={predictedHint}
            />
          )}
        </Stack>
      }
    />
  );
}
