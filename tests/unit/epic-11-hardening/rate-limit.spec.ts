import { rateLimit, resetRateLimit, getClientIp, __resetAllRateLimits } from '@/lib/rate-limit';

describe('rate-limit', () => {
  beforeEach(() => {
    __resetAllRateLimits();
    jest.useRealTimers();
  });

  test('allows up to the limit, then blocks', () => {
    for (let i = 0; i < 3; i++) {
      expect(rateLimit('k', 3, 60_000).allowed).toBe(true);
    }
    const blocked = rateLimit('k', 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  test('window expiry resets the counter', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    rateLimit('k', 1, 1_000);
    expect(rateLimit('k', 1, 1_000).allowed).toBe(false);
    jest.setSystemTime(new Date('2026-01-01T00:00:02Z'));
    expect(rateLimit('k', 1, 1_000).allowed).toBe(true);
  });

  test('resetRateLimit clears a key', () => {
    rateLimit('k', 1, 60_000);
    resetRateLimit('k');
    expect(rateLimit('k', 1, 60_000).allowed).toBe(true);
  });

  test('getClientIp prefers the first x-forwarded-for entry', () => {
    const h = new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' });
    expect(getClientIp(h)).toBe('1.2.3.4');
    expect(getClientIp(new Headers())).toBe('unknown');
  });
});
