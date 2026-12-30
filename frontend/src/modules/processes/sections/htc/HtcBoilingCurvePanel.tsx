import { useEffect, useMemo, useState } from 'react';
import { Alert, LinearProgress, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { formatValue } from '@/shared/ui/calc';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { HtcBoilingCurveChart } from './charts/HtcBoilingCurveChart';
import { HTC_BOILING_CURVE } from './constants/htc-boiling-curve.constants';
import { HTC_UI } from './constants/htc-ui.constants';
import { useBoilingCurve } from './hooks/useBoilingCurve';
import { useHtcDataFluid } from './hooks/useHtcDataFluid';
import { useHtcDataFluids } from './hooks/useHtcDataFluids';
import { toBoilingCurveRequest } from './mappers/boiling-curve-request.mapper';
import { formatHtcTemperature } from './mappers/format-htc-temperature.mapper';
import { htcMeasuredGroups } from './mappers/htc-measured-groups.mapper';
import { htcMethodLabel } from './mappers/htc-method-label.mapper';
import { htcTestConditions } from './mappers/htc-test-conditions.mapper';
import type { RegimeHint } from './types/regime-hint.type';
import type { BoilingCurveRequest } from './types/boiling-curve-request.type';
import type { HtcCurveQuantity } from './types/htc-curve-quantity.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcTemperatureUnit } from './types/htc-temperature-unit.type';

/** Calculated boiling curve of the chosen liquid with the measured points for the same conditions. */
export function HtcBoilingCurvePanel({
  draft,
  temperatureUnit,
  hint,
}: {
  draft: HtcDraft;
  temperatureUnit: HtcTemperatureUnit;
  hint?: RegimeHint;
}) {
  const [quantity, setQuantity] = useState<HtcCurveQuantity>('coefficient');
  const [logarithmic, setLogarithmic] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const formConditions = `${draft.values.T_fluid_K ?? ''}|${draft.values.P_Pa ?? ''}`;
  useEffect(() => {
    setPicked(null);
  }, [formConditions]);
  const compoundId = draft.liquidCompound?.id ?? null;
  const fluids = useHtcDataFluids();
  const hasData = Boolean(fluids.data?.some((fluid) => fluid.compoundId === compoundId));
  const measured = useHtcDataFluid(hasData ? compoundId : null);
  const sets = useMemo(() => measured.data?.sets ?? [], [measured.data]);
  const tests = useMemo(() => htcTestConditions(sets), [sets]);

  const formRequest = JSON.stringify(toBoilingCurveRequest(draft));
  const debounced = useDebouncedValue(formRequest, HTC_UI.regimeHintDebounce_ms);
  const formCurve = useBoilingCurve(JSON.parse(debounced) as BoilingCurveRequest | null);
  const formTarget = targetOf(formCurve.data, draft);
  const formGroups = formTarget ? htcMeasuredGroups(sets, formTarget) : [];

  const key = picked === HTC_BOILING_CURVE.formKey || tests.some((test) => test.key === picked)
    ? picked!
    : HTC_BOILING_CURVE.formKey;
  const test = tests.find((item) => item.key === key);
  const testCurve = useBoilingCurve(test ? toBoilingCurveRequest(draft, test) : null);
  const query = test ? testCurve : formCurve;
  const curve = query.data;
  const groups = test ? htcMeasuredGroups(sets, test) : formGroups;

  const named = (method: string | undefined) => {
    const label = htcMethodLabel(method);
    return label ? ` (${label})` : '';
  };
  const summary = curve?.peak && curve.minimum && curve.T_bath_K !== undefined
    ? `Bath ${formatHtcTemperature(curve.T_bath_K, temperatureUnit)}. `
      + `q1 ${formatValue(curve.peak.q_W_m2)} W/m²${named(curve.peak.fluxMethod)}. `
      + `T1 ${formatHtcTemperature(curve.peak.T_wall_K, temperatureUnit)}${named(curve.peak.method)}. `
      + `q2 ${formatValue(curve.minimum.q_W_m2)} W/m²${named(curve.minimum.fluxMethod)}. `
      + `T2 ${formatHtcTemperature(curve.minimum.T_wall_K, temperatureUnit)}${named(curve.minimum.method)}.`
    : groups.map((group) => group.name).join('; ') || null;
  const developed = !test && hint
    ? {
      minimum_K: hint.nucleateMinimumTemperature_K ?? hint.boilingTemperature_K,
      maximum_K: hint.nucleateMaximumTemperature_K,
    }
    : undefined;
  const windowLower_K = developed?.minimum_K !== undefined && developed.maximum_K !== undefined
    ? Math.min(developed.minimum_K, developed.maximum_K)
    : undefined;
  const windowUpper_K = developed?.minimum_K !== undefined && developed.maximum_K !== undefined
    ? Math.max(developed.minimum_K, developed.maximum_K)
    : undefined;
  const windowText = windowLower_K !== undefined && windowUpper_K !== undefined
    ? ` ${HTC_BOILING_CURVE.developedWindow} ${formatHtcTemperature(windowLower_K, temperatureUnit)}`
      + ` to ${formatHtcTemperature(windowUpper_K, temperatureUnit)}.`
    : '';

  return (
    <Stack spacing={1}>
      <TextField
        select
        size="small"
        label={HTC_BOILING_CURVE.conditionsLabel}
        value={key}
        onChange={(event) => setPicked(event.target.value)}
      >
        <MenuItem value={HTC_BOILING_CURVE.formKey}>{HTC_BOILING_CURVE.formLabel}</MenuItem>
        {tests.map((item) => (
          <MenuItem key={item.key} value={item.key}>
            Test: {item.label} ({item.points} points)
          </MenuItem>
        ))}
      </TextField>
      {query.isFetching && <LinearProgress />}
      {query.error && <Alert severity="error">{query.error.message}</Alert>}
      {test && !test.wallCompoundId && <Alert severity="info">{HTC_BOILING_CURVE.formWallUsed}</Alert>}
      {curve?.reason && <Alert severity="warning">No curve: {curve.reason}</Alert>}
      {curve && (curve.points.length > 0 || groups.length > 0) && (
        <HtcBoilingCurveChart
          curve={curve}
          groups={groups}
          quantity={quantity}
          logarithmic={logarithmic}
          temperatureUnit={temperatureUnit}
          developed={developed}
          subtitle={summary ? `${summary}${windowText}` : summary}
          actions={
            <>
              <ToggleButtonGroup exclusive size="small" value={quantity} onChange={(_, next: HtcCurveQuantity | null) => next && setQuantity(next)}>
                <ToggleButton value="coefficient" aria-label="Heat-transfer coefficient">h</ToggleButton>
                <ToggleButton value="flux" aria-label="Heat flux">q</ToggleButton>
              </ToggleButtonGroup>
              <ToggleButtonGroup exclusive size="small" value={logarithmic} onChange={(_, next: boolean | null) => next !== null && setLogarithmic(next)}>
                <ToggleButton value={true}>log</ToggleButton>
                <ToggleButton value={false}>linear</ToggleButton>
              </ToggleButtonGroup>
            </>
          }
        />
      )}
      {curve && groups.length === 0 && (
        <Alert severity="info">{hasData ? HTC_BOILING_CURVE.noMeasured : HTC_BOILING_CURVE.noMeasuredFluid}</Alert>
      )}
      {curve && curve.warnings.length > 0 && <Alert severity="info">{curve.warnings.join(' ')}</Alert>}
    </Stack>
  );
}

function targetOf(curve: ReturnType<typeof useBoilingCurve>['data'], draft: HtcDraft) {
  if (curve?.T_sat_K === undefined || curve.T_bath_K === undefined || curve.P_Pa === undefined) return null;
  return {
    P_Pa: curve.P_Pa,
    subcooling_K: curve.T_sat_K - curve.T_bath_K,
    wallCompoundId: draft.surfaceMaterialKind === 'metal' ? draft.surfaceMaterial : undefined,
    oxidized: false,
  };
}
