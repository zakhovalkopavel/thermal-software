import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminTokenRefreshTick } from './admin-token-refresh-tick';

describe('AdminTokenRefreshTick', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs immediately and again on each interval', () => {
    vi.useFakeTimers();
    const onTick = vi.fn();
    const stop = AdminTokenRefreshTick.start(onTick, 60_000);
    expect(onTick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(onTick).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(60_000);
    expect(onTick).toHaveBeenCalledTimes(3);
    stop();
    vi.advanceTimersByTime(60_000);
    expect(onTick).toHaveBeenCalledTimes(3);
  });
});
