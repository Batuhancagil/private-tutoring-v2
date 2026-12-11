import { computeAchievements, computeStreaks } from '@/lib/achievements';
import { parseDateOnly } from '@/lib/date-utils';

const day = (d: string, right = 10, wrong = 0) => ({
  date: parseDateOnly(d),
  rightCount: right,
  wrongCount: wrong,
  emptyCount: 0,
  bonusCount: 0,
});

describe('streaks', () => {
  const today = parseDateOnly('2026-12-11');

  test('current streak counts back from today', () => {
    const r = computeStreaks(['2026-12-09', '2026-12-10', '2026-12-11'], today);
    expect(r.current).toBe(3);
    expect(r.loggedToday).toBe(true);
  });

  test('streak stays alive until the end of today', () => {
    const r = computeStreaks(['2026-12-09', '2026-12-10'], today);
    expect(r.current).toBe(2);
    expect(r.loggedToday).toBe(false);
  });

  test('a gap breaks the streak; longest is kept', () => {
    const r = computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-08'], today);
    expect(r.current).toBe(0);
    expect(r.longest).toBe(4);
    expect(r.firstReached.get(3)).toBe('2026-12-03');
  });

  test('crosses month boundaries', () => {
    const r = computeStreaks(['2026-11-30', '2026-12-01'], parseDateOnly('2026-12-01'));
    expect(r.current).toBe(2);
  });
});

describe('achievements', () => {
  const today = parseDateOnly('2026-12-11');

  test('badges and weekly numbers', () => {
    const logs = Array.from({ length: 7 }, (_, i) => day(`2026-12-${String(5 + i).padStart(2, '0')}`, 90, 10));
    const a = computeAchievements(logs, today);
    expect(a.currentStreak).toBe(7);
    expect(a.totalQuestions).toBe(700);
    expect(a.weekQuestions).toBe(700);
    expect(a.weekAccuracy).toBe(90);
    const byId = Object.fromEntries(a.badges.map((b) => [b.id, b]));
    expect(byId['first-log'].earned).toBe(true);
    expect(byId['streak-7'].earned).toBe(true);
    expect(byId['streak-7'].earnedOn).toBe('2026-12-11');
    expect(byId['streak-30'].earned).toBe(false);
    expect(byId['total-1000'].earned).toBe(false);
    expect(byId['accuracy-week'].earned).toBe(true);
  });

  test('days with zero questions do not count', () => {
    const a = computeAchievements([day('2026-12-11', 0, 0)], today);
    expect(a.currentStreak).toBe(0);
    expect(a.badges.find((b) => b.id === 'first-log')?.earned).toBe(false);
  });
});
