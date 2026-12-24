import { describe, expect, it } from 'vitest';
import { solutionRequestFromForm } from './solution-request.mapper';

describe('solutionRequestFromForm', () => {
  it('builds a single-salt request', () => {
    expect(solutionRequestFromForm([{ formula: 'NaCl', massPercent: 10 }], 25, 1)).toEqual({
      kind: 'single',
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 298.15,
      pressurePa: 101325,
    });
  });

  it('accepts a Kelvin form temperature', () => {
    expect(
      solutionRequestFromForm([{ formula: 'NaCl', massPercent: 10 }], 298.15, 1, 'K').temperatureK,
    ).toBe(298.15);
  });

  it('builds a mixture request for two salts', () => {
    const request = solutionRequestFromForm(
      [
        { formula: 'NaCl', massPercent: 5 },
        { formula: 'KCl', massPercent: 5 },
      ],
      25,
      1,
    );
    expect(request.kind).toBe('mixture');
    if (request.kind === 'mixture') {
      expect(request.components).toHaveLength(2);
    }
  });

  it('rejects a salt total of 100 wt%', () => {
    expect(() =>
      solutionRequestFromForm(
        [
          { formula: 'NaCl', massPercent: 60 },
          { formula: 'KCl', massPercent: 40 },
        ],
        25,
        1,
      ),
    ).toThrow(/less than 100/);
  });
});
