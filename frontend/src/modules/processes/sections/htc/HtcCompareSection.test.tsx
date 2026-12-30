import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import { HtcCompareSection } from './HtcCompareSection';
import type { CorrelationInfo } from './types/correlation-info.type';

const CORRELATIONS: CorrelationInfo[] = [
  { name: 'churchill_chu', title: 'Churchill–Chu', geometry: ['vertical_plate'] },
  { name: 'churchill_chu_all_ra', title: 'Churchill–Chu all Ra', geometry: ['vertical_plate'] },
];

describe('HtcCompareSection', () => {
  it('opens individual keys with more and closes them with less at the bottom', async () => {
    render(<HtcCompareSection draft={HTC_DEFAULTS.draft} ordered={CORRELATIONS} onDraft={vi.fn()} />);
    expect(screen.getByRole('button', { name: '… more' })).toBeInTheDocument();
    expect(screen.queryByText('Compare Churchill–Chu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '… more' }));
    expect(screen.getByText('Compare Churchill–Chu')).toBeInTheDocument();
    expect(screen.getByText('Compare Churchill–Chu all Ra')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '… more' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'less' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'less' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '… more' })).toBeInTheDocument();
      expect(screen.queryByText('Compare Churchill–Chu')).not.toBeInTheDocument();
    });
  });
});
