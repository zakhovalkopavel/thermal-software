import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { htcRegimeHintRows } from './mappers/htc-regime-hint-rows.mapper';
import { HtcRegimeRangeTable } from './HtcRegimeRangeTable';

const HINT = {
  regime: 'convection' as const,
  boilingTemperature_K: 373.15,
  criticalTemperature_K: 403.15,
  leidenfrostTemperature_K: 493.15,
  q_crit_W_m2: 3.141e6,
  q_min_W_m2: 18960,
  missingBoundaries: [],
  notes: [],
};

describe('HtcRegimeRangeTable', () => {
  it('shows probable regime, Tsat and Leidenfrost as table rows', () => {
    render(<HtcRegimeRangeTable hint={HINT} rows={htcRegimeHintRows(HINT, 'C')} />);
    expect(screen.queryByText(/Probable regime:/)).not.toBeInTheDocument();
    expect(screen.getByText('Probable regime')).toBeInTheDocument();
    expect(screen.getByText('convection')).toBeInTheDocument();
    expect(screen.getByText((_, node) => node?.textContent === 'Tsat')).toBeInTheDocument();
    expect(screen.getByText('100 °C')).toBeInTheDocument();
    expect(screen.getByText('Leidenfrost')).toBeInTheDocument();
    expect(screen.getByText('220 °C')).toBeInTheDocument();
  });
});
