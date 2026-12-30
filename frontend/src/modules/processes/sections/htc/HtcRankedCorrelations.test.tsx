import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HtcRankedCorrelations } from './HtcRankedCorrelations';
import type { CorrelationInfo } from './types/correlation-info.type';
import type { RankedCorrelation } from './types/ranked-correlation.type';

const CORRELATIONS: CorrelationInfo[] = [
  { name: 'churchill_chu', title: 'Churchill–Chu', geometry: ['vertical_plate'] },
  { name: 'raithby_hollands_vertical_plate', title: 'Raithby–Hollands vertical plate', geometry: ['vertical_plate'] },
];

const RANKED: RankedCorrelation[] = [
  { name: 'churchill_chu', rank: 1, rangeValid: true, auto: true },
  { name: 'raithby_hollands_vertical_plate', rank: 2, rangeValid: true, auto: false },
];

describe('HtcRankedCorrelations', () => {
  it('opens remaining ranks with more and closes them with less at the bottom', async () => {
    render(<HtcRankedCorrelations ranked={RANKED} correlations={CORRELATIONS} />);
    expect(screen.getByText('1. Churchill–Chu (Auto)')).toBeInTheDocument();
    expect(screen.queryByText('2. Raithby–Hollands vertical plate')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '… more' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '… more' }));
    expect(screen.getByText('2. Raithby–Hollands vertical plate')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '… more' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'less' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'less' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '… more' })).toBeInTheDocument();
      expect(screen.queryByText('2. Raithby–Hollands vertical plate')).not.toBeInTheDocument();
    });
  });
});
