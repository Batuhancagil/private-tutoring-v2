import { addDays, toISODate } from '@/lib/date-utils';

/**
 * Streaks and badges, computed from a student's daily progress logs.
 * Pure functions: callers pass the log rows and "today" (Istanbul calendar day).
 */

export interface DailyLog {
  date: Date; // UTC-midnight calendar day
  rightCount: number;
  wrongCount: number;
  emptyCount: number;
  bonusCount: number;
}

export interface Badge {
  id: string;
  title: string; // Turkish UI copy
  description: string;
  earned: boolean;
  earnedOn?: string; // YYYY-MM-DD
  progress?: { current: number; target: number; unit?: string };
}

export interface Achievements {
  currentStreak: number;
  longestStreak: number;
  loggedToday: boolean;
  activeDays: number;
  totalQuestions: number;
  weekQuestions: number; // last 7 days including today
  weekAccuracy: number | null;
  badges: Badge[];
}

function questions(l: DailyLog) {
  return l.rightCount + l.wrongCount + l.emptyCount + l.bonusCount;
}

/** Days with at least one question logged, as a sorted unique list of YYYY-MM-DD */
function activeDayList(logs: DailyLog[]): string[] {
  const byDay = new Map<string, number>();
  for (const l of logs) {
    const key = toISODate(l.date);
    byDay.set(key, (byDay.get(key) ?? 0) + questions(l));
  }
  return Array.from(byDay.entries())
    .filter(([, q]) => q > 0)
    .map(([d]) => d)
    .sort();
}

export function computeStreaks(days: string[], today: Date) {
  const set = new Set(days);
  const todayKey = toISODate(today);
  const loggedToday = set.has(todayKey);

  // Current streak: count back from today (or yesterday, if today not logged yet)
  let cursor = loggedToday ? today : addDays(today, -1);
  let current = 0;
  while (set.has(toISODate(cursor))) {
    current++;
    cursor = addDays(cursor, -1);
  }

  // Longest streak, plus the day each length was first reached
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  const firstReached = new Map<number, string>();
  for (const d of days) {
    run = prev && toISODate(addDays(new Date(`${prev}T00:00:00Z`), 1)) === d ? run + 1 : 1;
    if (!firstReached.has(run)) firstReached.set(run, d);
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest, loggedToday, firstReached };
}

export function computeAchievements(logs: DailyLog[], today: Date): Achievements {
  const days = activeDayList(logs);
  const { current, longest, loggedToday, firstReached } = computeStreaks(days, today);

  const totalQuestions = logs.reduce((a, l) => a + questions(l), 0);
  const weekStart = addDays(today, -6);
  const weekLogs = logs.filter((l) => l.date >= weekStart && l.date <= today);
  const weekQuestions = weekLogs.reduce((a, l) => a + questions(l), 0);
  const weekAnswered = weekLogs.reduce((a, l) => a + l.rightCount + l.wrongCount + l.emptyCount, 0);
  const weekRight = weekLogs.reduce((a, l) => a + l.rightCount, 0);
  const weekAccuracy = weekAnswered > 0 ? Math.round((weekRight / weekAnswered) * 1000) / 10 : null;

  // Day on which the running question total first reached `target`
  const sorted = [...logs].sort((a, b) => a.date.getTime() - b.date.getTime());
  const reachedTotalOn = (target: number) => {
    let sum = 0;
    for (const l of sorted) {
      sum += questions(l);
      if (sum >= target) return toISODate(l.date);
    }
    return undefined;
  };

  const streakBadge = (id: string, n: number, title: string): Badge => ({
    id,
    title,
    description: `${n} gün üst üste soru çöz`,
    earned: longest >= n,
    earnedOn: firstReached.get(n),
    progress: { current: Math.min(Math.max(current, 0), n), target: n },
  });
  const totalBadge = (id: string, n: number, title: string): Badge => {
    const on = reachedTotalOn(n);
    return {
      id,
      title,
      description: `Toplam ${n.toLocaleString('tr-TR')} soru çöz`,
      earned: !!on,
      earnedOn: on,
      progress: { current: Math.min(totalQuestions, n), target: n },
    };
  };

  const badges: Badge[] = [
    {
      id: 'first-log',
      title: 'İlk Adım',
      description: 'İlk günlük girişini yap',
      earned: days.length > 0,
      earnedOn: days[0],
    },
    streakBadge('streak-3', 3, 'Isınma Turu'),
    streakBadge('streak-7', 7, 'Bir Haftalık Seri'),
    streakBadge('streak-30', 30, 'Bir Aylık Seri'),
    totalBadge('total-1000', 1000, 'Bin Soru'),
    totalBadge('total-5000', 5000, 'Beş Bin Soru'),
    {
      id: 'accuracy-week',
      title: 'Keskin Nişancı',
      description: 'Son 7 günde en az 200 soruda %85 doğruluk',
      earned: weekAnswered >= 200 && (weekAccuracy ?? 0) >= 85,
      progress:
        weekAnswered >= 200
          ? { current: Math.min(Math.round(weekAccuracy ?? 0), 85), target: 85, unit: '%' }
          : { current: weekAnswered, target: 200 },
    },
  ];

  return {
    currentStreak: current,
    longestStreak: longest,
    loggedToday,
    activeDays: days.length,
    totalQuestions,
    weekQuestions,
    weekAccuracy,
    badges,
  };
}
