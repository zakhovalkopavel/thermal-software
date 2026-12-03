import { describe, expect, it } from 'vitest';
import { siteCopyrightText } from './site-copyright-text.util';

describe('siteCopyrightText', () => {
  it('uses a single year in the start year', () => {
    expect(siteCopyrightText(2026)).toBe('© 2026');
  });

  it('uses a range after the start year', () => {
    expect(siteCopyrightText(2028)).toBe('© 2026–2028');
  });
});
