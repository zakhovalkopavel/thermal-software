import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Stack } from '@mui/material';
import { CalculatorPage, ResultPanel } from '@/shared/ui/calc';
import { useSearchParamState } from '@/shared/hooks/useSearchParamState';
import { atmToPa } from '@/shared/utils/atm-to-pa';
import { paToAtm } from '@/shared/utils/pa-to-atm';
import { useCompoundGasBounds } from '../../hooks/useCompoundGasBounds';
import { useCompoundLiquidBounds } from '../../hooks/useCompoundLiquidBounds';
import { useCompoundSolidBounds } from '../../hooks/useCompoundSolidBounds';
import { useCompoundSearch } from '../../hooks/useCompoundSearch';
import { applyGasTemperatureBounds } from '../../mappers/apply-gas-temperature-bounds.mapper';
import { toTemperatureGrid } from '../../mappers/temperature-grid.mapper';
import type { CompoundSelection } from '../../types/compound-selection.type';
import type { MaterialPhase } from '../../types/material-phase.type';
import type { TemperatureSweep } from '../../types/temperature-sweep.type';
import { useGasCompoundConstants } from '../gases/hooks/useGasCompoundConstants';
import { usePureGasProperties } from '../gases/hooks/usePureGasProperties';
import { OTHER_MATERIALS_UI } from './constants/other-materials-ui.constants';
import { useSolidCompoundProperties } from './hooks/useSolidCompoundProperties';
import { selectionFromCompoundParam } from './mappers/selection-from-compound-param.mapper';
import { OtherMaterialForm } from './OtherMaterialForm';
import { OtherMaterialIdentity } from './OtherMaterialIdentity';
import { OtherMaterialResults } from './OtherMaterialResults';
import type { OtherMaterialRequest } from './types/other-material-request.type';
import { SECTION_INFO_PATHS } from '@/modules/cms/constants/section-info-paths.constants';

function pickPhase(
  preferred: MaterialPhase,
  gasCapable: boolean,
  liquidCapable: boolean,
  solidCapable: boolean,
): MaterialPhase {
  if (preferred === 'gas' && gasCapable) return 'gas';
  if (preferred === 'liquid' && liquidCapable) return 'liquid';
  if (preferred === 'solid' && solidCapable) return 'solid';
  if (gasCapable) return 'gas';
  if (liquidCapable) return 'liquid';
  if (solidCapable) return 'solid';
  return preferred;
}

export function OtherMaterialsSection() {
  const [compoundParam, setCompoundParam] = useSearchParamState(OTHER_MATERIALS_UI.param);
  const [selection, setSelection] = useState<CompoundSelection | null>(() => selectionFromCompoundParam(compoundParam));
  const [sweep, setSweep] = useState<TemperatureSweep>(OTHER_MATERIALS_UI.defaultSweep);
  const [pressure, setPressure] = useState<number | null>(OTHER_MATERIALS_UI.defaultPressure_atm);
  const [phase, setPhase] = useState<MaterialPhase>('gas');
  const [request, setRequest] = useState<OtherMaterialRequest | null>(null);
  const [identityOnly, setIdentityOnly] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const compoundId = selection?.source === 'compound' ? selection.id : null;
  const pressure_Pa = pressure != null && pressure > 0 ? atmToPa(pressure) : null;
  // Keep last valid P for bounds while the pressure field is empty mid-edit.
  const boundsPressureRef = useRef(atmToPa(OTHER_MATERIALS_UI.defaultPressure_atm));
  if (pressure_Pa != null) boundsPressureRef.current = pressure_Pa;
  const boundsPressure_Pa = boundsPressureRef.current;
  const needsEnrichment = Boolean(compoundId && selection?.source === 'compound' && !selection.formula);
  const enrich = useCompoundSearch(compoundId ?? '', false, needsEnrichment);
  const gasBounds = useCompoundGasBounds(compoundId, boundsPressure_Pa);
  const liquidBounds = useCompoundLiquidBounds(compoundId, boundsPressure_Pa);
  const solidBounds = useCompoundSolidBounds(compoundId);

  const fluidRequest =
    request && request.phase !== 'solid'
      ? {
          mode: request.mode,
          gases: [request.compound],
          temperatures_K: request.temperatures_K,
          P_Pa: request.P_Pa,
          phase: request.phase,
        }
      : null;
  const solidRequest =
    request && request.phase === 'solid'
      ? { compoundId: request.compound.id, temperatures_K: request.temperatures_K }
      : null;

  const fluidResult = usePureGasProperties(fluidRequest);
  const solidResult = useSolidCompoundProperties(solidRequest);
  const propsResult = request?.phase === 'solid' ? solidResult : fluidResult;

  const constantIds = useMemo(
    () => (request ? [request.compound.id] : compoundId ? [compoundId] : []),
    [request, compoundId],
  );
  const constants = useGasCompoundConstants(constantIds);

  useEffect(() => {
    const hit = enrich.data?.[0];
    if (!hit || !compoundId) return;
    const id = hit.compoundId ?? hit.id;
    if (id !== compoundId) return;
    setSelection({
      source: 'compound',
      id,
      label: hit.name,
      formula: hit.formula,
      displayFormula: hit.displayFormula,
      cas: hit.cas,
      className: hit.class,
      group: hit.group,
    });
  }, [compoundId, enrich.data]);

  const gasCapable = Boolean(gasBounds.data?.capable);
  const liquidCapable = Boolean(liquidBounds.data?.capable);
  const solidCapable = Boolean(solidBounds.data?.capable);
  const activeBounds =
    phase === 'liquid'
      ? liquidBounds.data
      : phase === 'solid'
        ? solidBounds.data
        : gasBounds.data;

  useEffect(() => {
    if (!activeBounds) return;
    if (activeBounds.Tmin_K == null && activeBounds.Tmax_K == null) return;
    const nextBounds = activeBounds;
    setSweep((current) => {
      const next = applyGasTemperatureBounds(current, nextBounds, {
        clampMax: true,
        resetInterval: true,
      });
      if (next.value === current.value && next.from === current.from && next.to === current.to) return current;
      return next;
    });
  }, [
    activeBounds?.Tmin_K,
    activeBounds?.Tmax_K,
    phase === 'liquid' ? liquidBounds.data?.P_Pa : phase === 'gas' ? gasBounds.data?.P_Pa : undefined,
    compoundId,
    phase,
  ]);

  const boundsChecked =
    Boolean(compoundId)
    && (Boolean(gasBounds.data) || gasBounds.isError || gasBounds.isFetched)
    && (Boolean(liquidBounds.data) || liquidBounds.isError || liquidBounds.isFetched)
    && (Boolean(solidBounds.data) || solidBounds.isError || solidBounds.isFetched);

  useEffect(() => {
    if (!compoundId || !boundsChecked) return;
    setPhase((current) => pickPhase(current, gasCapable, liquidCapable, solidCapable));
  }, [compoundId, boundsChecked, gasCapable, liquidCapable, solidCapable]);

  const boundsHint = useMemo(() => {
    if (!activeBounds) return null;
    if (phase === 'solid') {
      const Tm = solidBounds.data?.meltingPoint_K;
      const Td = solidBounds.data?.decompositionTemperature_K;
      const TdEst = solidBounds.data?.estimatedDecompositionTemperature_K;
      const parts = [
        Tm != null ? `Tm ${Tm.toFixed(2)} K` : null,
        Td != null ? `Td ${Td.toFixed(2)} K` : null,
        TdEst != null ? `Td (est.) ${TdEst.toFixed(2)} K` : null,
        solidBounds.data?.Tmin_K != null ? `from ${solidBounds.data.Tmin_K.toFixed(0)} K` : null,
      ].filter(Boolean);
      return parts.length
        ? `Solid · ${parts.join(' · ')}${solidBounds.data?.message ? ` — ${solidBounds.data.message}` : ''}`
        : 'Solid';
    }
    if (phase === 'liquid') {
      const Tm = liquidBounds.data?.meltingPoint_K;
      const Tb = liquidBounds.data?.boilingPoint_K;
      const Td = liquidBounds.data?.decompositionTemperature_K;
      const TdEst = liquidBounds.data?.estimatedDecompositionTemperature_K;
      const P_Pa = liquidBounds.data?.P_Pa;
      const tbLabel =
        Tb != null && liquidBounds.data?.boilingPointSource === 'vaporPressure' && P_Pa != null
          ? `Tb ${Tb.toFixed(2)} K at ${paToAtm(P_Pa).toFixed(2)} atm`
          : Tb != null
            ? `Tb ${Tb.toFixed(2)} K`
            : null;
      const parts = [
        Tm != null ? `Tm ${Tm.toFixed(2)} K` : null,
        tbLabel,
        Td != null ? `Td ${Td.toFixed(2)} K` : null,
        TdEst != null ? `Td (est.) ${TdEst.toFixed(2)} K` : null,
      ].filter(Boolean);
      return parts.length
        ? `Liquid · ${parts.join(' · ')}${liquidBounds.data?.message ? ` — ${liquidBounds.data.message}` : ''}`
        : null;
    }
    if (!gasBounds.data?.boilingPoint_K) return null;
    const Tb = gasBounds.data.boilingPoint_K.toFixed(2);
    const source =
      gasBounds.data.boilingPointSource === 'vaporPressure'
        ? `Tb at ${paToAtm(gasBounds.data.P_Pa).toFixed(2)} atm`
        : 'normal Tb (≈1 atm)';
    const Td = gasBounds.data.decompositionTemperature_K;
    const TdEst = gasBounds.data.estimatedDecompositionTemperature_K;
    const max =
      gasBounds.data.Tmax_K != null
        ? Td != null && Math.abs(gasBounds.data.Tmax_K - Td) < 1e-6
          ? ` · to Td ${Td.toFixed(0)} K`
          : ` · to ${gasBounds.data.Tmax_K.toFixed(0)} K`
        : '';
    const est = TdEst != null ? ` · Td (est.) ${TdEst.toFixed(0)} K` : '';
    return `Gas above ${Tb} K (${source})${max}${est}${gasBounds.data.message ? ` — ${gasBounds.data.message}` : ''}`;
  }, [activeBounds, gasBounds.data, liquidBounds.data, solidBounds.data, phase]);

  const changeSelection = (next: CompoundSelection | null) => {
    setSelection(next);
    setRequest(null);
    setIdentityOnly(false);
    setFormError(null);
    setPhase('gas');
    const id = next?.source === 'compound' ? next.id : null;
    if (id !== compoundParam) setCompoundParam(id);
  };

  const calculate = () => {
    if (!selection || selection.source !== 'compound') {
      setFormError('Select a compound from the catalogue.');
      return;
    }
    const canCalculate = gasCapable || liquidCapable || solidCapable;
    if (!canCalculate) {
      if (!boundsChecked) {
        setFormError('Checking phase data for this compound…');
        return;
      }
      setRequest(null);
      setIdentityOnly(true);
      setFormError(null);
      return;
    }
    const effectivePhase = pickPhase(phase, gasCapable, liquidCapable, solidCapable);
    if ((effectivePhase === 'gas' || effectivePhase === 'liquid') && (pressure == null || pressure <= 0)) {
      setFormError('Enter a positive pressure.');
      return;
    }
    try {
      const boundedSweep =
        activeBounds && (activeBounds.Tmin_K != null || activeBounds.Tmax_K != null)
          ? applyGasTemperatureBounds(sweep, activeBounds, { clampMax: true })
          : sweep;
      if (boundedSweep !== sweep) setSweep(boundedSweep);
      setRequest({
        compound: { source: 'compound', id: selection.id, label: selection.label },
        temperatures_K: toTemperatureGrid(boundedSweep),
        P_Pa: atmToPa(pressure ?? OTHER_MATERIALS_UI.defaultPressure_atm),
        unit: boundedSweep.unit,
        mode: boundedSweep.mode,
        phase: effectivePhase,
      });
      setIdentityOnly(false);
      setFormError(null);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  const compoundSelection = selection?.source === 'compound' ? selection : null;
  const showIdentity = Boolean(compoundSelection && (identityOnly || request || selection));

  return (
    <CalculatorPage
      title="Other materials"
      infoPath={SECTION_INFO_PATHS.otherMaterials}
      inputs={
        <OtherMaterialForm
          selection={selection}
          onSelectionChange={changeSelection}
          sweep={sweep}
          onSweepChange={setSweep}
          pressure_atm={pressure}
          onPressureChange={setPressure}
          phase={phase}
          onPhaseChange={setPhase}
          gasCapable={gasCapable}
          liquidCapable={liquidCapable}
          solidCapable={solidCapable}
          boundsChecked={boundsChecked}
          boundsHint={boundsHint}
          onCalculate={calculate}
          loading={
            propsResult.isLoading
            || gasBounds.isFetching
            || liquidBounds.isFetching
            || solidBounds.isFetching
          }
          formError={formError}
        />
      }
      results={
        <ResultPanel
          loading={Boolean(request) && propsResult.isLoading}
          error={request ? propsResult.firstError : null}
          hasResult={Boolean(showIdentity)}
        >
          {compoundSelection && (
            <Stack spacing={2}>
              <OtherMaterialIdentity selection={compoundSelection} />
              {identityOnly && !request && (
                <Alert severity="info">
                  Showing catalogue identity only — no gas, liquid or solid calculation for this compound.
                </Alert>
              )}
              {request && propsResult.isComplete && !propsResult.allFailed && (
                <OtherMaterialResults
                  request={request}
                  rows={propsResult.rows}
                  constantsByGasId={constants.byGasId}
                />
              )}
              {request && propsResult.allFailed && (
                <Alert severity="warning">
                  Property endpoints failed for this compound at the selected conditions ({request.phase}).
                </Alert>
              )}
            </Stack>
          )}
        </ResultPanel>
      }
    />
  );
}
