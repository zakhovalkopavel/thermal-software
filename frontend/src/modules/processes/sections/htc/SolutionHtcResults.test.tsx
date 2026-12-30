import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { htcApi } from './api/htc.api';
import { SolutionHtcResults } from './SolutionHtcResults';
import type { SolutionHtcRequest } from './types/solution-htc-request.type';
import type { SolutionHtcResult } from './types/solution-htc-result.type';
import type { SolutionHtcSweepResult } from './types/solution-htc-sweep-result.type';

vi.mock('./api/htc.api', () => ({
  htcApi: { solutionHtcSweep: vi.fn() },
}));
vi.mock('@/shared/ui/charts', () => ({
  XYLineChart: ({ title }: { title: string; actions?: ReactNode }) => <h3>{title}</h3>,
}));

const REQUEST: SolutionHtcRequest = {
  solute: 'NaCl',
  massFraction: 0.1,
  temperatureK: 293.15,
  pressurePa: 101325,
  T_surface_K: 385,
  geometry: 'vertical_plate',
  dimensions: { b: 0.4 },
  surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: 'metal' },
  T_initial_K: 1123.15,
  partRadius_m: 0.009,
};

const POINT = {
  solute: 'NaCl', massFraction: 0.1, temperatureK: 293.15, T_surface_K: 385, flag: 'in_range',
  h_W_m2K: 3500, Nu: 40, Pr: 2, Gr: 1e6, Ra: 2e6, beta_1_K: 0.0008,
  density_kg_m3: 1000, viscosity_Pa_s: 0.0003, thermalConductivity_W_mK: 0.67,
  heatCapacity_J_kgK: 4200, correlation: 'rohsenow',
  nucleate: { alpha_W_m2K: 3500, Nu: 40, capillaryLength_m: 0.002, duration_s: null },
};

const RESULT: SolutionHtcResult = {
  primary: POINT,
  comparison: null,
  regimeHint: {
    regime: 'nucleate',
    boilingTemperature_K: 375.3,
    nucleateMaximumTemperature_K: 400.3,
    missingBoundaries: [],
    notes: [],
  },
  correlations: [],
};

const sweepOf = (axis: SolutionHtcSweepResult['axis']): SolutionHtcSweepResult => ({
  axis,
  primary: [POINT],
  comparison: null,
});

describe('htc › SolutionHtcResults', () => {
  beforeEach(() => {
    vi.mocked(htcApi.solutionHtcSweep).mockImplementation(async (input) => sweepOf(input.axis));
  });

  it('draws HTC versus concentration and HTC versus bath temperature', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SolutionHtcResults
          request={REQUEST}
          result={RESULT}
          units={{ temperature: 'K', pressure: 'Pa' }}
          correlations={[]}
        />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('HTC versus bath temperature')).toBeInTheDocument();
    expect(await screen.findByText('HTC versus concentration')).toBeInTheDocument();
    await waitFor(() => expect(htcApi.solutionHtcSweep).toHaveBeenCalledTimes(2));
    expect(vi.mocked(htcApi.solutionHtcSweep).mock.calls.map((call) => call[0].surface)).toEqual([
      REQUEST.surface,
      REQUEST.surface,
    ]);
  });
});
