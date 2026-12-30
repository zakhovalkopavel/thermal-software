import { describe, expect, it } from 'vitest';
import { htcSurfaceSolidError } from './htc-surface-solid-error.mapper';

describe('htc › surface solid window', () => {
  it('keeps a solid below melting and refuses the melt', () => {
    expect(htcSurfaceSolidError(1358, 800)).toBeNull();
    expect(htcSurfaceSolidError(1358, 1358)).toBe('Surface is not solid at the surface temperature.');
    expect(htcSurfaceSolidError(null, 2000)).toBeNull();
    expect(htcSurfaceSolidError(1188, null)).toBeNull();
  });
});
