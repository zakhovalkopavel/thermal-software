import { describe, expect, it } from 'vitest';
import { htcCitation } from './htc-citation.mapper';

describe('htcCitation', () => {
  it('splits author names and the year', () => {
    expect(htcCitation('Hesse1973')).toBe('Hesse 1973');
    expect(htcCitation('BuiDhir1985')).toBe('Bui & Dhir 1985');
    expect(htcCitation('KalininBerlinKostiouk1987')).toBe('Kalinin, Berlin & Kostiouk 1987');
  });
});
