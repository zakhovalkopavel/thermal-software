import { describe, expect, it } from 'vitest';
import { formatValue } from '@/shared/ui/calc';
import { htcRegimeFluxLines } from './htc-regime-flux-lines.mapper';

describe('htc › regime-flux-lines', () => {
  it('lists CHF and MHF when the hint carries them', () => {
    expect(
      htcRegimeFluxLines({
        regime: 'convection',
        q_crit_W_m2: 3.141e6,
        q_min_W_m2: 18960,
        missingBoundaries: [],
        notes: [],
      }),
    ).toEqual([
      `Critical heat flux: ${formatValue(3.141e6)} W/m²`,
      `Minimum heat flux: ${formatValue(18960)} W/m²`,
    ]);
  });

  it('omits flux lines when the hint has no CHF or MHF', () => {
    expect(htcRegimeFluxLines({ regime: 'convection', missingBoundaries: [], notes: [] })).toEqual([]);
  });
});
