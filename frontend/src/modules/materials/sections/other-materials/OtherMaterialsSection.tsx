import { useEffect, useState } from 'react';
import { Stack } from '@mui/material';
import { SECTION_INFO_PATHS } from '@/modules/cms/constants/section-info-paths.constants';
import { CalculatorPage, ResultPanel } from '@/shared/ui/calc';
import { useSearchParamState } from '@/shared/hooks/useSearchParamState';
import { useTemperatureSweep } from '../../hooks/useTemperatureSweep';
import { applyGasTemperatureBounds } from '../../mappers/apply-gas-temperature-bounds.mapper';
import { toTemperatureGrid } from '../../mappers/temperature-grid.mapper';
import type { CompoundSelection } from '../../types/compound-selection.type';
import type { MaterialPhase } from '../../types/material-phase.type';
import { OTHER_MATERIALS_UI } from './constants/other-materials-ui.constants';
import { useCompoundPhaseProperties } from './hooks/useCompoundPhaseProperties';
import { useMaterialPhases } from './hooks/useMaterialPhases';
import { useNamedCompound } from './hooks/useNamedCompound';
import { pickPhase } from './mappers/pick-phase.mapper';
import { selectionFromCompoundParam } from './mappers/selection-from-compound-param.mapper';
import { OtherMaterialConstants } from './OtherMaterialConstants';
import { OtherMaterialForm } from './OtherMaterialForm';
import { OtherMaterialIdentity } from './OtherMaterialIdentity';
import { OtherMaterialResults } from './OtherMaterialResults';
import type { OtherMaterialRequest } from './types/other-material-request.type';

export function OtherMaterialsSection() {
  const [compoundParam, setCompoundParam] = useSearchParamState(OTHER_MATERIALS_UI.param);
  const [selection, setSelection] = useState<CompoundSelection | null>(() => selectionFromCompoundParam(compoundParam));
  const [sweep, setSweep] = useTemperatureSweep(OTHER_MATERIALS_UI.defaultSweep);
  const [pressure_Pa, setPressure] = useState<number | null>(OTHER_MATERIALS_UI.defaultPressure_Pa);
  // Last valid P: the pressure field can be empty while it is being edited.
  const [boundsPressure_Pa, setBoundsPressure] = useState<number>(OTHER_MATERIALS_UI.defaultPressure_Pa);
  const [preferredPhase, setPreferredPhase] = useState<MaterialPhase>('gas');
  const [request, setRequest] = useState<OtherMaterialRequest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const compoundId = selection?.source === 'compound' ? selection.id : null;
  const phases = useMaterialPhases(compoundId, boundsPressure_Pa);
  const phase = pickPhase(preferredPhase, phases);
  const result = useCompoundPhaseProperties(request);

  const compound = useNamedCompound(selection);

  const activeBounds = phases.bounds[phase];
  const Tmin_K = activeBounds?.Tmin_K ?? null;
  const Tmax_K = activeBounds?.Tmax_K ?? null;
  useEffect(() => {
    if (Tmin_K == null && Tmax_K == null) return;
    setSweep((current) =>
      applyGasTemperatureBounds(current, { Tmin_K, Tmax_K }, { clampMax: true, resetInterval: true }),
    );
  }, [Tmin_K, Tmax_K, compoundId, phase, setSweep]);

  const changeSelection = (next: CompoundSelection | null) => {
    setSelection(next);
    setRequest(null);
    setFormError(null);
    setPreferredPhase('gas');
    const id = next?.source === 'compound' ? next.id : null;
    if (id !== compoundParam) setCompoundParam(id);
  };

  const changePressure = (next: number | null) => {
    setPressure(next);
    if (next != null && next > 0) setBoundsPressure(next);
  };

  // Results belong to the state they were calculated for.
  const changePhase = (next: MaterialPhase) => {
    setPreferredPhase(next);
    setRequest(null);
    setFormError(null);
  };

  const calculate = () => {
    if (!compoundId || !phases.calculable.includes(phase)) return;
    if (phase !== 'solid' && (pressure_Pa == null || pressure_Pa <= 0)) {
      setFormError('Enter a positive pressure.');
      return;
    }
    try {
      const bounded = applyGasTemperatureBounds(sweep, { Tmin_K, Tmax_K }, { clampMax: true });
      setSweep(bounded);
      setRequest({
        compoundId,
        phase,
        temperatures_K: toTemperatureGrid(bounded),
        P_Pa: pressure_Pa ?? OTHER_MATERIALS_UI.defaultPressure_Pa,
      });
      setFormError(null);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  return (
    <CalculatorPage
      title="Other materials"
      infoPath={SECTION_INFO_PATHS.otherMaterials}
      inputs={
        <OtherMaterialForm
          selection={compound ?? selection}
          onSelectionChange={changeSelection}
          sweep={sweep}
          onSweepChange={setSweep}
          pressure_Pa={pressure_Pa}
          onPressureChange={changePressure}
          phase={phase}
          onPhaseChange={changePhase}
          phases={phases}
          onCalculate={calculate}
          loading={result.isLoading || phases.loading}
          formError={formError}
        />
      }
      results={
        <ResultPanel loading={result.isLoading} error={result.error} hasResult={Boolean(compound)}>
          {compound && (
            <Stack spacing={2}>
              <OtherMaterialIdentity selection={compound} />
              {result.data && request && (
                <OtherMaterialResults name={compound.label} phase={result.data.phase} rows={result.data.rows} />
              )}
              {phases.constants && <OtherMaterialConstants constants={phases.constants} />}
            </Stack>
          )}
        </ResultPanel>
      }
    />
  );
}
