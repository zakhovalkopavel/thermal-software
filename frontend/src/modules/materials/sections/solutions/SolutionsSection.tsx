import { useState } from 'react';
import { CalculatorPage, ResultPanel } from '@/shared/ui/calc';
import { SECTION_INFO_PATHS } from '../../../cms/constants/section-info-paths.constants';
import { SOLUTIONS_UI } from './constants/solutions-ui.constants';
import { useSolutionProperties } from './hooks/useSolutionProperties';
import { useSolutionSalts } from './hooks/useSolutionSalts';
import { convertSolutionTemperatureUnit } from './mappers/convert-solution-temperature-unit.mapper';
import { solutionRequestFromForm } from './mappers/solution-request.mapper';
import { SolutionConditionsForm } from './SolutionConditionsForm';
import { SolutionPropertyPlots } from './SolutionPropertyPlots';
import { SolutionResults } from './SolutionResults';
import type { SolutionCalculateRequest } from './types/solution-calculate-request.type';
import type { SolutionSaltRow } from './types/solution-salt-row.type';
import type { SolutionTemperatureUnit } from './types/solution-temperature-unit.type';

export function SolutionsSection() {
  const salts = useSolutionSalts();
  const [rows, setRows] = useState<SolutionSaltRow[]>([
    { formula: 'NaCl', massPercent: SOLUTIONS_UI.defaultMassPercent },
  ]);
  const [temperature, setTemperature] = useState<number | null>(SOLUTIONS_UI.defaultTemperature_C);
  const [temperatureUnit, setTemperatureUnit] = useState<SolutionTemperatureUnit>(
    SOLUTIONS_UI.defaultTemperatureUnit,
  );
  const [pressure_atm, setPressureAtm] = useState<number | null>(SOLUTIONS_UI.defaultPressure_atm);
  const [request, setRequest] = useState<SolutionCalculateRequest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const result = useSolutionProperties(request);

  const changeTemperatureUnit = (unit: SolutionTemperatureUnit) => {
    setTemperature((current) => convertSolutionTemperatureUnit(current, temperatureUnit, unit));
    setTemperatureUnit(unit);
  };

  const calculate = () => {
    try {
      setRequest(solutionRequestFromForm(rows, temperature, pressure_atm, temperatureUnit));
      setFormError(null);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  return (
    <CalculatorPage
      title="Aqueous solutions"
      description="One or more salts in water. Single-salt results stay inside the homogeneous liquid window set by freeze-out, salt saturation, and boiling."
      infoPath={SECTION_INFO_PATHS.solutions}
      inputsWidth="wide"
      inputs={
        <SolutionConditionsForm
          salts={salts.data ?? []}
          rows={rows}
          onRowsChange={setRows}
          temperature={temperature}
          onTemperatureChange={setTemperature}
          temperatureUnit={temperatureUnit}
          onTemperatureUnitChange={changeTemperatureUnit}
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
              <SolutionResults
                request={request}
                result={result.data}
                salts={salts.data ?? []}
                temperatureUnit={temperatureUnit}
              />
              {request.kind === 'single' && (
                <SolutionPropertyPlots
                  request={request}
                  result={result.data}
                  temperatureUnit={temperatureUnit}
                />
              )}
            </>
          )}
        </ResultPanel>
      }
    />
  );
}
