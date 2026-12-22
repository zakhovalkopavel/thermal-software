import { useState } from 'react';
import { CalculatorPage, ResultPanel } from '@/shared/ui/calc';
import { SOLUTIONS_UI } from './constants/solutions-ui.constants';
import { useSolutionProperties } from './hooks/useSolutionProperties';
import { useSolutionSalts } from './hooks/useSolutionSalts';
import { solutionRequestFromForm } from './mappers/solution-request.mapper';
import { SolutionConditionsForm } from './SolutionConditionsForm';
import { SolutionPropertyPlots } from './SolutionPropertyPlots';
import { SolutionResults } from './SolutionResults';
import type { SolutionCalculateRequest } from './types/solution-calculate-request.type';
import type { SolutionSaltRow } from './types/solution-salt-row.type';

export function SolutionsSection() {
  const salts = useSolutionSalts();
  const [rows, setRows] = useState<SolutionSaltRow[]>([
    { formula: 'NaCl', massPercent: SOLUTIONS_UI.defaultMassPercent },
  ]);
  const [temperature_C, setTemperatureC] = useState<number | null>(SOLUTIONS_UI.defaultTemperature_C);
  const [pressure_atm, setPressureAtm] = useState<number | null>(SOLUTIONS_UI.defaultPressure_atm);
  const [request, setRequest] = useState<SolutionCalculateRequest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const result = useSolutionProperties(request);

  const calculate = () => {
    try {
      setRequest(solutionRequestFromForm(rows, temperature_C, pressure_atm));
      setFormError(null);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  return (
    <CalculatorPage
      title="Aqueous solutions"
      description="One or more salts in water. Single-salt results stay inside the homogeneous liquid window set by freeze-out, salt saturation, and boiling."
      inputsWidth="wide"
      inputs={
        <SolutionConditionsForm
          salts={salts.data ?? []}
          rows={rows}
          onRowsChange={setRows}
          temperature_C={temperature_C}
          onTemperatureChange={setTemperatureC}
          pressure_atm={pressure_atm}
          onPressureChange={setPressureAtm}
          onCalculate={calculate}
          loading={result.isLoading}
          formError={formError}
        />
      }
      results={
        <ResultPanel
          loading={result.isLoading}
          error={result.error ?? salts.error}
          hasResult={Boolean(request && result.data)}
        >
          {request && result.data && (
            <>
              <SolutionResults request={request} result={result.data} salts={salts.data ?? []} />
              {request.kind === 'single' && (
                <SolutionPropertyPlots request={request} result={result.data} />
              )}
            </>
          )}
        </ResultPanel>
      }
    />
  );
}
