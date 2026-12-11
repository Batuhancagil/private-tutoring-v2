import { toZonedISODate, parseDateOnly, addDays, toISODate, calendarDayOf } from '@/lib/date-utils';

describe('date-utils (Europe/Istanbul business day)', () => {
  test('late evening UTC is already the next day in Istanbul', () => {
    // 2026-12-10 22:30 UTC == 2026-12-11 01:30 in Istanbul (UTC+3)
    const instant = new Date('2026-12-10T22:30:00Z');
    expect(toZonedISODate(instant, 'Europe/Istanbul')).toBe('2026-12-11');
    expect(toZonedISODate(instant, 'UTC')).toBe('2026-12-10');
  });

  test('parseDateOnly returns UTC midnight', () => {
    const d = parseDateOnly('2026-02-28');
    expect(d.toISOString()).toBe('2026-02-28T00:00:00.000Z');
    expect(parseDateOnly('2026-02-28T15:00:00.000Z').toISOString()).toBe('2026-02-28T00:00:00.000Z');
  });

  test('parseDateOnly rejects invalid dates', () => {
    expect(() => parseDateOnly('2026-02-30')).toThrow();
    expect(() => parseDateOnly('not-a-date')).toThrow();
  });

  test('addDays crosses month and year boundaries', () => {
    expect(toISODate(addDays(parseDateOnly('2026-12-31'), 1))).toBe('2027-01-01');
    expect(toISODate(addDays(parseDateOnly('2026-03-01'), -1))).toBe('2026-02-28');
  });

  test('calendarDayOf maps an instant to its Istanbul calendar day', () => {
    expect(toISODate(calendarDayOf(new Date('2026-12-10T21:00:00Z')))).toBe('2026-12-11');
    expect(toISODate(calendarDayOf(new Date('2026-12-10T20:59:59Z')))).toBe('2026-12-10');
  });
});
