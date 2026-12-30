import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { htcApi } from './api/htc.api';
import { HtcBoilingCurvePanel } from './HtcBoilingCurvePanel';
import { HTC_BOILING_CURVE } from './constants/htc-boiling-curve.constants';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import type { BoilingCurve } from './types/boiling-curve.type';
import type { BoilingCurveRequest } from './types/boiling-curve-request.type';
import type { HtcDataSet } from './types/htc-data-set.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { RegimeHint } from './types/regime-hint.type';

vi.mock('./api/htc.api', () => ({
  htcApi: { boilingCurve: vi.fn(), htcDataFluid: vi.fn(), htcDataFluids: vi.fn() },
}));
vi.mock('@/shared/ui/charts', () => ({
  XYLineChart: ({ title, subtitle, actions, series, markers }: {
    title: string; subtitle: ReactNode; actions: ReactNode; series: { name: string }[]; markers: { name: string }[];
  }) => (
    <div>
      <h3>{title}</h3>
      <p>{subtitle}</p>
      {actions}
      <ul>{[...series, ...markers].map((item) => <li key={item.name}>{item.name}</li>)}</ul>
    </div>
  ),
}));

const row = (deltaT_K: number, q_W_m2: number) => ({
  deltaT_K, T_wall_K: 309 + deltaT_K, q_W_m2, h_W_m2K: q_W_m2 / deltaT_K,
});
const CURVE = {
  T_sat_K: 309, T_bath_K: 309, P_Pa: 101325,
  peak: { ...row(35, 3e5), method: 'kalinin-1987-peak', fluxMethod: 'lienhard-dhir' },
  minimum: { ...row(80, 2e4), method: 'carbajo', fluxMethod: 'dhir-purohit' },
  points: [row(1, 10), row(35, 3e5), row(80, 2e4), row(120, 3e4)], warnings: [],
} as unknown as BoilingCurve;
const set = (conditions: HtcDataSet['conditions']): HtcDataSet => ({
  id: JSON.stringify(conditions), kind: 'boiling-curve', ref: 'BuiDhir1985', pages: '1',
  conditions: { pressurePa: 101325, bulkSubcoolingK: 0, ...conditions },
  points: [{ wallSuperheatK: 20, heatFlux_W_m2: 1e5, alpha_W_m2K: 5e3 }],
});
const draft: HtcDraft = {
  ...HTC_DEFAULTS.draft,
  fluidMode: 'liquid',
  liquidCompound: { source: 'compound', id: 'Pentane', label: 'Pentane', formula: 'C5H12', displayFormula: 'C5H12', cas: null },
  values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 309 },
};

function curveFrom(request: BoilingCurveRequest, curve: BoilingCurve): BoilingCurve {
  if (curve.reason) return curve;
  return {
    ...curve,
    P_Pa: request.P_Pa,
    T_bath_K: request.T_fluid_K ?? curve.T_bath_K,
  };
}

function show(sets: HtcDataSet[], curve: BoilingCurve = CURVE, hint?: RegimeHint) {
  vi.mocked(htcApi.boilingCurve).mockImplementation(async (request) => curveFrom(request, curve));
  vi.mocked(htcApi.htcDataFluid).mockResolvedValue({ compoundId: 'Pentane', name: 'Pentane', sets });
  vi.mocked(htcApi.htcDataFluids).mockResolvedValue(sets.length > 0
    ? [{ compoundId: 'Pentane', name: 'Pentane', formula: 'C5H12', displayFormula: 'C5H12', cas: null, sets: {}, points: 1 }]
    : []);
  const client = new QueryClient();
  const tree = (next: HtcDraft) => (
    <QueryClientProvider client={client}>
      <HtcBoilingCurvePanel draft={next} temperatureUnit="K" hint={hint} />
    </QueryClientProvider>
  );
  const view = render(tree(draft));
  return { redraw: (next: HtcDraft) => view.rerender(tree(next)) };
}

async function pickFirstTest() {
  fireEvent.mouseDown(await screen.findByLabelText(HTC_BOILING_CURVE.conditionsLabel));
  fireEvent.click(await screen.findByRole('option', { name: /^Test:/ }));
  await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
}

describe('HtcBoilingCurvePanel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('opens on the form values and draws matching measured points', async () => {
    show([set({ wall: 'copper', wallCompoundId: 'copper' })]);
    expect(await screen.findByDisplayValue(HTC_BOILING_CURVE.formKey)).toBeInTheDocument();
    expect(await screen.findByText(HTC_BOILING_CURVE.curveName)).toBeInTheDocument();
    expect(await screen.findByText('Bui & Dhir 1985: copper')).toBeInTheDocument();
    expect(screen.queryByText(HTC_BOILING_CURVE.formWallUsed)).not.toBeInTheDocument();
  });

  it('recalculates the form curve when the fluid temperature or pressure changes', async () => {
    const { redraw } = show([set({ wall: 'copper', wallCompoundId: 'copper' })]);
    expect(await screen.findByDisplayValue(HTC_BOILING_CURVE.formKey)).toBeInTheDocument();
    await pickFirstTest();
    expect(screen.getByRole('combobox', { name: HTC_BOILING_CURVE.conditionsLabel })).toHaveTextContent(/Test: 1.01 bar, boiling bath, copper/);
    redraw({ ...draft, values: { ...draft.values, T_fluid_K: 280 } });
    expect(await screen.findByDisplayValue(HTC_BOILING_CURVE.formKey)).toBeInTheDocument();
    expect(await screen.findByText(/Bath 280 K/)).toBeInTheDocument();
    expect(htcApi.boilingCurve).toHaveBeenCalledWith(expect.objectContaining({ T_fluid_K: 280 }));
    await pickFirstTest();
    redraw({ ...draft, values: { ...draft.values, T_fluid_K: 280, P_Pa: 200000 } });
    expect(await screen.findByDisplayValue(HTC_BOILING_CURVE.formKey)).toBeInTheDocument();
    await waitFor(() => {
      expect(htcApi.boilingCurve).toHaveBeenCalledWith(expect.objectContaining({ P_Pa: 200000, T_fluid_K: 280 }));
    });
  });

  it('names the algorithm of q1, T1, q2 and T2', async () => {
    show([set({ wall: 'copper', wallCompoundId: 'copper' })]);
    expect(await screen.findByText(/q1 .*Lienhard–Dhir/)).toBeInTheDocument();
    expect(screen.getByText(/T1 .*Kalinin 1987/)).toBeInTheDocument();
    expect(screen.getByText(/q2 .*Dhir & Purohit/)).toBeInTheDocument();
    expect(screen.getByText(/T2 .*Carbajo/)).toBeInTheDocument();
  });

  it('names the developed-nucleate window of the form', async () => {
    show([], CURVE, {
      regime: 'convection',
      nucleateMinimumTemperature_K: 320,
      nucleateMaximumTemperature_K: 340,
      missingBoundaries: [],
      notes: [],
    });
    expect(await screen.findByText(/Developed nucleate 320 K to 340 K/)).toBeInTheDocument();
  });

  it('prints the cooler developed-nucleate wall first', async () => {
    show([], CURVE, {
      regime: 'convection',
      nucleateMinimumTemperature_K: 340,
      nucleateMaximumTemperature_K: 320,
      missingBoundaries: [],
      notes: [],
    });
    expect(await screen.findByText(/Developed nucleate 320 K to 340 K/)).toBeInTheDocument();
  });

  it('switches between the coefficient and the flux', async () => {
    show([set({ wall: 'copper', wallCompoundId: 'copper' })]);
    expect(await screen.findByText('HTC over T')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Heat flux' }));
    expect(await screen.findByText('Heat flux over T')).toBeInTheDocument();
  });

  it('opens on a linear scale', async () => {
    show([set({ wall: 'copper', wallCompoundId: 'copper' })]);
    expect(await screen.findByRole('button', { name: 'linear' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'log' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('says when the wall of a test is unknown', async () => {
    show([set({})]);
    await pickFirstTest();
    expect(await screen.findByText(HTC_BOILING_CURVE.formWallUsed)).toBeInTheDocument();
  });

  it('keeps the points and names their source when no curve is formed', async () => {
    show([set({ wall: 'copper', wallCompoundId: 'copper' })], { points: [], warnings: [], reason: 'No properties.' });
    await pickFirstTest();
    expect(await screen.findByText('No curve: No properties.')).toBeInTheDocument();
    expect(await screen.findAllByText('Bui & Dhir 1985: copper')).toHaveLength(2);
  });

  it('draws the curve alone for a liquid without measured data', async () => {
    show([]);
    expect(await screen.findByText(HTC_BOILING_CURVE.noMeasuredFluid)).toBeInTheDocument();
    expect(htcApi.htcDataFluid).not.toHaveBeenCalled();
  });
});
