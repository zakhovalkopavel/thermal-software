import { describe, expect, it } from 'vitest';
import { pickPhase } from './pick-phase.mapper';

describe('pickPhase', () => {
  it('keeps a state that has only constants and otherwise prefers one that can be calculated', () => {
    expect(pickPhase('solid', { calculable: ['gas'], selectable: ['gas', 'solid'] })).toBe('solid');
    expect(pickPhase('gas', { calculable: ['solid'], selectable: ['liquid', 'solid'] })).toBe('solid');
    expect(pickPhase('gas', { calculable: [], selectable: [] })).toBe('gas');
  });
});
