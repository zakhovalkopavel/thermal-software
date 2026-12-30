import { useCallback, useState } from 'react';
import { Alert, Box, MenuItem, Stack, TextField } from '@mui/material';
import { CalculateButton, CalculatorPage, ResultCard, ResultPanel } from '@/shared/ui/calc';
import { CompoundAutocomplete } from '../../../materials';
import type { CompoundSelection } from '../../../materials';
import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import { CHF_DEFAULTS } from './constants/chf-defaults.constants';
import { useChf } from './hooks/useChf';
import { useChfSaturationTemperature } from './hooks/useChfSaturationTemperature';
import type { ChfInput } from './types/chf-input.type';
import { SECTION_INFO_PATHS } from '@/modules/cms/constants/section-info-paths.constants';

const FIELDS = [
  { key: 'T_sat_K', label: 'Tₛₐₜ', unit: 'K', min: 1, required: true },
  { key: 'P_Pa', label: 'Pressure', unit: 'Pa', min: 1 },
  { key: 'deltaT_sub_K', label: 'ΔT_sub', unit: 'K', min: 0 },
  { key: 'length_m', label: 'Radius / plate side', unit: 'm', min: 0, helperText: 'Required for a horizontal cylinder' },
] as const;

export function ChfCalculator() {
  const [geometry, setGeometry] = useState<ChfInput['geometry']>(CHF_DEFAULTS.geometry);
  const [liquid, setLiquid] = useState<Extract<CompoundSelection, { source: 'compound' }> | null>(
    CHF_DEFAULTS.water,
  );
  const [values, setValues] = useState<Record<string, number | null>>({
    T_sat_K: CHF_DEFAULTS.T_sat_K,
    P_Pa: CHF_DEFAULTS.P_Pa,
    deltaT_sub_K: CHF_DEFAULTS.deltaT_sub_K,
    length_m: null,
  });
  const [input, setInput] = useState<ChfInput | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const chf = useChf(input);
  const setTsat = useCallback((T_sat_K: number) => {
    setValues((previous) => ({ ...previous, T_sat_K }));
  }, []);
  useChfSaturationTemperature(liquid?.id ?? null, values.P_Pa, setTsat);

  const calculate = () => {
    if (!liquid) {
      setFormError('Choose a liquid.');
      return;
    }
    if (values.T_sat_K === null) {
      setFormError('Enter saturation temperature.');
      return;
    }
    if (geometry === 'horizontal_cylinder' && !(values.length_m !== null && values.length_m > 0)) {
      setFormError('Enter the cylinder radius.');
      return;
    }
    setInput({
      geometry,
      compoundId: liquid.id,
      phase: 'liquid',
      T_sat_K: values.T_sat_K,
      ...(values.P_Pa !== null ? { P_Pa: values.P_Pa } : {}),
      ...(values.deltaT_sub_K !== null ? { deltaT_sub_K: values.deltaT_sub_K } : {}),
      ...(values.length_m !== null ? { length_m: values.length_m } : {}),
    });
    setFormError(null);
  };

  return (
    <CalculatorPage
      infoPath={SECTION_INFO_PATHS.htcChf}
      inputs={
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            event.preventDefault();
            calculate();
          }}
        >
          <CompoundAutocomplete
            label="Liquid"
            value={liquid}
            includeRegistry={false}
            gasesOnly={false}
            liquidsOnly
            onChange={(selection: CompoundSelection | null) =>
              setLiquid(selection?.source === 'compound' ? selection : null)
            }
          />
          <TextField
            select
            size="small"
            fullWidth
            label="CHF surface"
            value={geometry}
            onChange={(event) => setGeometry(event.target.value as ChfInput['geometry'])}
          >
            <MenuItem value="large_plate">Large plate</MenuItem>
            <MenuItem value="horizontal_cylinder">Horizontal cylinder</MenuItem>
          </TextField>
          <NumberFieldGrid
            fields={[...FIELDS]}
            values={values}
            onChange={(key, value) => setValues((previous) => ({ ...previous, [key]: value }))}
          />
          {formError && <Alert severity="warning">{formError}</Alert>}
          <Box>
            <CalculateButton loading={chf.isFetching} />
          </Box>
        </Stack>
      }
      results={
        <ResultPanel loading={chf.isLoading} error={chf.error} hasResult={Boolean(chf.data && input)}>
          {chf.data && (
            <Stack spacing={1}>
              <ResultCard label="q_crit,sat" value={chf.data.q_crit_sat_W_m2} unit="W/m²" />
              <ResultCard label="q_crit" value={chf.data.q_crit_W_m2} unit="W/m²" />
              <ResultCard label="q_min" value={chf.data.q_min_W_m2} unit="W/m²" />
              <ResultCard label="K" value={chf.data.K} />
              {chf.data.warning && <Alert severity="warning">{chf.data.warning}</Alert>}
            </Stack>
          )}
        </ResultPanel>
      }
    />
  );
}
