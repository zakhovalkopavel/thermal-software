import { Stack, Typography } from '@mui/material';
import { ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { SOLUTION_RESULT_PROPERTIES } from './constants/solution-result-properties.constants';
import { kelvinToSolutionTemperature } from './mappers/kelvin-to-solution-temperature.mapper';
import { solutionTemperatureUnitLabel } from './mappers/solution-temperature-unit-label.mapper';
import type { PropertyPrediction } from './types/property-prediction.type';
import type { SolutionResultsProps } from './types/solution-results-props.type';

type ResultRow = {
  property: string;
  value: number | null;
  unit: string;
  flag: string;
  detail: string;
};

export function SolutionResults({ request, result, salts, temperatureUnit }: SolutionResultsProps) {
  const temperatureLabel = solutionTemperatureUnitLabel(temperatureUnit);
  const rows: ResultRow[] = SOLUTION_RESULT_PROPERTIES.flatMap(({ key, label }) => {
    const prediction = result[key] as PropertyPrediction | undefined;
    if (!prediction) return [];
    const boilingValue = key === 'boilingTemperature' ? prediction.value : null;
    return [{
      property: label,
      value: boilingValue !== null
        ? kelvinToSolutionTemperature(boilingValue, temperatureUnit)
        : prediction.value,
      unit: boilingValue !== null ? temperatureLabel : (prediction.unit ?? ''),
      flag: prediction.flag,
      detail: prediction.message ?? prediction.confidence ?? '',
    }];
  });
  const columns: ResultTableColumn<ResultRow>[] = [
    { key: 'property', label: 'Property' },
    { key: 'value', label: 'Value', digits: 5 },
    { key: 'unit', label: 'Unit' },
    { key: 'flag', label: 'Flag' },
    { key: 'detail', label: 'Source' },
  ];
  const composition =
    request.kind === 'single'
      ? `${request.solute} ${(request.massFraction * 100).toFixed(2)} wt%`
      : request.components
          .map((row) => `${row.solute} ${(row.massFraction * 100).toFixed(2)} wt%`)
          .join(' + ');
  const names = (request.kind === 'single' ? [request.solute] : request.components.map((row) => row.solute))
    .map((formula) => salts.find((salt) => salt.formula === formula)?.name ?? formula)
    .join(', ');

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle1">{composition}</Typography>
      <Typography variant="body2" color="text.secondary">
        {names} · {kelvinToSolutionTemperature(result.temperatureK, temperatureUnit).toFixed(2)} {temperatureLabel} · {result.pressurePa.toFixed(0)} Pa
      </Typography>
      <ResultTable columns={columns} rows={rows} />
    </Stack>
  );
}
