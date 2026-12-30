import { describe, expect, it } from 'vitest';
import { htcWallLabel } from './htc-wall-label.mapper';

describe('htcWallLabel', () => {
  it('names the wall, its oxide and a missing wall', () => {
    expect(htcWallLabel({ wall: 'copper' })).toBe('copper');
    expect(htcWallLabel({ wall: 'AISI 304', oxidized: true })).toBe('AISI 304, oxidized');
    expect(htcWallLabel({})).toBe('wall not stated');
  });
});
