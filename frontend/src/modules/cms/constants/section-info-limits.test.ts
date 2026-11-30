import { describe, expect, it } from 'vitest';
import { SECTION_INFO_LIMITS } from './section-info-paths.constants';

describe('SECTION_INFO_LIMITS', () => {
  it('allows 5000 plain characters for in-page bodyHtml', () => {
    expect(SECTION_INFO_LIMITS.SHORT_INTRO_CHARS).toBe(300);
    expect(SECTION_INFO_LIMITS.FULL_INFO_PLAIN_CHARS).toBe(5000);
  });
});
