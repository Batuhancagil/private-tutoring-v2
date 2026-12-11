import { prisma } from '@/lib/prisma';
import { addDays, todayDate, toISODate, calendarDayOf } from '@/lib/date-utils';
import { summarizeExam } from '@/lib/mock-exams';
import { computeAchievements } from '@/lib/achievements';

const pct = (right: number, total: number) => (total > 0 ? Math.round((right / total) * 1000) / 10 : null);

/**
 * A compact, model-friendly picture of one student's work. Contains no
 * personal data beyond the username.
 */
export async function buildStudentContext(studentId: string, opts: { days?: number } = {}) {
  const today = todayDate();
  const days = opts.days ?? 28;
  const since = addDays(today, -days + 1);

  const [student, assignments, logs, exams] = await Promise.all([
    prisma.user.findUnique({ where: { id: studentId }, select: { username: true, teacherId: true } }),
    prisma.assignment.findMany({
      where: { studentId },
      include: { topic: { select: { id: true, name: true, lesson: { select: { name: true } } } } },
      orderBy: { startDate: 'asc' },
    }),
    prisma.progressLog.findMany({
      where: { studentId },
      select: { assignmentId: true, date: true, rightCount: true, wrongCount: true, emptyCount: true, bonusCount: true },
    }),
    prisma.mockExam.findMany({
      where: { studentId },
      include: { results: true },
      orderBy: { date: 'desc' },
      take: 6,
    }),
  ]);
  if (!student) return null;

  const achievements = computeAchievements(logs, today);
  const assignmentById = new Map(assignments.map((a) => [a.id, a]));

  // Per-topic totals over all time
  const topicStats = new Map<string, { lesson: string; topic: string; right: number; wrong: number; empty: number; lastLog: string | null; recentAnswered: number }>();
  for (const a of assignments) {
    if (!topicStats.has(a.topicId)) {
      topicStats.set(a.topicId, { lesson: a.topic.lesson.name, topic: a.topic.name, right: 0, wrong: 0, empty: 0, lastLog: null, recentAnswered: 0 });
    }
  }
  const daily = new Map<string, { right: number; wrong: number; empty: number }>();
  for (const log of logs) {
    const a = assignmentById.get(log.assignmentId);
    if (!a) continue;
    const s = topicStats.get(a.topicId)!;
    s.right += log.rightCount;
    s.wrong += log.wrongCount;
    s.empty += log.emptyCount;
    const day = toISODate(log.date);
    if (!s.lastLog || day > s.lastLog) s.lastLog = day;
    if (log.date >= since) {
      s.recentAnswered += log.rightCount + log.wrongCount + log.emptyCount;
      const d = daily.get(day) ?? { right: 0, wrong: 0, empty: 0 };
      d.right += log.rightCount;
      d.wrong += log.wrongCount;
      d.empty += log.emptyCount;
      daily.set(day, d);
    }
  }

  const solvedByAssignment = new Map<string, number>();
  for (const log of logs) {
    solvedByAssignment.set(
      log.assignmentId,
      (solvedByAssignment.get(log.assignmentId) ?? 0) + log.rightCount + log.wrongCount + log.emptyCount
    );
  }

  return {
    student: student.username,
    today: toISODate(today),
    teacherId: student.teacherId,
    streak: {
      current: achievements.currentStreak,
      longest: achievements.longestStreak,
      loggedToday: achievements.loggedToday,
      last7DaysQuestions: achievements.weekQuestions,
      last7DaysAccuracy: achievements.weekAccuracy,
    },
    topics: Array.from(topicStats.entries()).map(([topicId, s]) => {
      const total = s.right + s.wrong + s.empty;
      return {
        topicId,
        lesson: s.lesson,
        topic: s.topic,
        answered: total,
        accuracy: pct(s.right, total),
        answeredLastPeriod: s.recentAnswered,
        lastLog: s.lastLog,
      };
    }),
    assignments: assignments
      .filter((a) => calendarDayOf(a.endDate) >= addDays(today, -14))
      .map((a) => ({
        lesson: a.topic.lesson.name,
        topic: a.topic.name,
        topicId: a.topicId,
        start: toISODate(calendarDayOf(a.startDate)),
        end: toISODate(calendarDayOf(a.endDate)),
        questionCount: a.questionCount,
        dailyTarget: a.dailyTarget,
        solved: solvedByAssignment.get(a.id) ?? 0,
        status: calendarDayOf(a.endDate) < today ? 'ended' : calendarDayOf(a.startDate) > today ? 'upcoming' : 'active',
      })),
    dailyLast: Array.from(daily.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, d]) => ({ date, ...d })),
    periodDays: days,
    mockExams: exams.map((e) => {
      const s = summarizeExam(e.examType, e.results);
      return {
        date: toISODate(e.date),
        name: e.name,
        type: e.examType,
        net: s.totalNet,
        subjects: s.subjects.map((x) => ({ subject: x.subject, net: x.net, right: x.rightCount, wrong: x.wrongCount, empty: x.emptyCount })),
      };
    }),
  };
}

export type StudentContext = NonNullable<Awaited<ReturnType<typeof buildStudentContext>>>;

/** Topics and resources the teacher can assign (their own and the global ones). */
export async function buildTopicCatalog(teacherId: string) {
  const lessons = await prisma.lesson.findMany({
    where: { OR: [{ teacherId }, { teacherId: null }] },
    include: {
      topics: {
        include: { resources: { select: { id: true, name: true, questionCount: true } } },
        orderBy: { name: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  });
  return lessons.flatMap((l) =>
    l.topics.map((t) => ({
      topicId: t.id,
      lesson: l.name,
      topic: t.name,
      resources: t.resources.map((r) => ({ resourceId: r.id, name: r.name, questionCount: r.questionCount })),
    }))
  ).slice(0, 400);
}

export type TopicCatalog = Awaited<ReturnType<typeof buildTopicCatalog>>;
