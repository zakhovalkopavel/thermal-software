import { describe, expect, it } from 'vitest';
import { AdminJwtExpiry } from './admin-jwt-expiry';

function tokenWithExp(expSeconds: number): string {
  const payload = btoa(JSON.stringify({ exp: expSeconds }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `hdr.${payload}.sig`;
}

describe('AdminJwtExpiry', () => {
  it('reads exp as milliseconds', () => {
    expect(AdminJwtExpiry.readExpMs(tokenWithExp(1_700_000_000))).toBe(
      1_700_000_000_000,
    );
  });

  it('returns null for an unreadable token', () => {
    expect(AdminJwtExpiry.readExpMs('not-a-jwt')).toBeNull();
  });

  it('treats a token as fresh when exp is beyond the lead window', () => {
    const nowMs = 1_000_000;
    const token = tokenWithExp(Math.floor((nowMs + 180_000) / 1000));
    expect(AdminJwtExpiry.isFreshEnough(token, 120_000, nowMs)).toBe(true);
    expect(AdminJwtExpiry.isFreshEnough(token, 120_000, nowMs + 100_000)).toBe(
      false,
    );
  });
});
