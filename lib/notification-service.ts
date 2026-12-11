import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { JWTPayload } from '@/lib/auth';
import { addDays, todayDate, toISODate } from '@/lib/date-utils';
import { computeStreaks } from '@/lib/achievements';
import { getParentChildIds } from '@/lib/student-access';
import { calculateDaysUntilExpiration } from '@/lib/subscription-helpers';

/**
 * In-app notifications, computed on request (no table, no cron).
 * The UI renders `type` + `params` through i18n; `link` is where a click goes.
 */
export type NotificationType =
  | 'unread_messages'
  | 'log_reminder' // student: active assignment, nothing logged today
  | 'streak_at_risk' // student: streak > 0 and nothing logged today
  | 'open_alerts' // teacher/parent: unresolved low-accuracy alerts
  | 'inactive_students' // teacher/parent: active assignment but no log yesterday
  | 'new_teacher_notes' // parent: notes written in the last 7 days
  | 'subscription_expiring'; // teacher: subscription ends within 7 days

export interface AppNotification {
  id: string;
  type: NotificationType;
  severity: 'info' | 'warning' | 'critical';
  params: Record<string, string | number | string[]>;
  link: string;
}

async function unreadMessages(userId: string, link: string): Promise<AppNotification[]> {
  const count = await prisma.message.count({ where: { receiverId: userId, read: false } });
  return count > 0 ? [{ id: 'unread_messages', type: 'unread_messages', severity: 'info', params: { count }, link }] : [];
}

/** Students (of the given ids) that have an assignment covering `day` but no log on `day` */
async function studentsWithoutLog(studentIds: string[], day: Date) {
  if (studentIds.length === 0) return [];
  const active = await prisma.assignment.findMany({
    where: { studentId: { in: studentIds }, startDate: { lte: day }, endDate: { gte: day } },
    select: { studentId: true },
    distinct: ['studentId'],
  });
  if (active.length === 0) return [];
  const logged = await prisma.progressLog.findMany({
    where: { studentId: { in: active.map((a) => a.studentId) }, date: day },
    select: { studentId: true },
    distinct: ['studentId'],
  });
  const loggedSet = new Set(logged.map((l) => l.studentId));
  const missingIds = active.map((a) => a.studentId).filter((id) => !loggedSet.has(id));
  return prisma.user.findMany({ where: { id: { in: missingIds } }, select: { id: true, username: true } });
}

async function forStudent(user: JWTPayload): Promise<AppNotification[]> {
  const today = todayDate();
  const out = await unreadMessages(user.userId, '/student/messages');

  const [activeToday, loggedToday] = await Promise.all([
    prisma.assignment.count({ where: { studentId: user.userId, startDate: { lte: today }, endDate: { gte: today } } }),
    prisma.progressLog.count({ where: { studentId: user.userId, date: today } }),
  ]);

  if (loggedToday === 0) {
    const recent = await prisma.progressLog.findMany({
      where: { studentId: user.userId, date: { gte: addDays(today, -60) } },
      select: { date: true, rightCount: true, wrongCount: true, emptyCount: true, bonusCount: true },
    });
    const days = Array.from(
      new Set(
        recent
          .filter((l) => l.rightCount + l.wrongCount + l.emptyCount + l.bonusCount > 0)
          .map((l) => toISODate(l.date))
      )
    ).sort();
    const { current } = computeStreaks(days, today);
    if (current > 0) {
      out.push({ id: 'streak_at_risk', type: 'streak_at_risk', severity: 'warning', params: { days: current }, link: '/student/dashboard' });
    } else if (activeToday > 0) {
      out.push({ id: 'log_reminder', type: 'log_reminder', severity: 'warning', params: {}, link: '/student/dashboard' });
    }
  }
  return out;
}

async function forTeacher(user: JWTPayload): Promise<AppNotification[]> {
  const out = await unreadMessages(user.userId, '/teacher/messages');
  const students = await prisma.user.findMany({
    where: { teacherId: user.userId, role: UserRole.STUDENT },
    select: { id: true },
  });
  const ids = students.map((s) => s.id);

  const alerts = ids.length
    ? await prisma.accuracyAlert.count({ where: { studentId: { in: ids }, resolved: false } })
    : 0;
  if (alerts > 0) {
    out.push({ id: 'open_alerts', type: 'open_alerts', severity: 'critical', params: { count: alerts }, link: '/teacher/dashboard' });
  }

  const inactive = await studentsWithoutLog(ids, addDays(todayDate(), -1));
  if (inactive.length > 0) {
    out.push({
      id: 'inactive_students',
      type: 'inactive_students',
      severity: 'warning',
      params: { count: inactive.length, names: inactive.slice(0, 5).map((s) => s.username) },
      link: '/teacher/students',
    });
  }

  const subscription = await prisma.subscription.findUnique({ where: { teacherId: user.userId }, select: { endDate: true } });
  if (subscription) {
    const days = calculateDaysUntilExpiration(subscription.endDate);
    if (days >= 0 && days <= 7) {
      out.push({
        id: 'subscription_expiring',
        type: 'subscription_expiring',
        severity: days <= 2 ? 'critical' : 'warning',
        params: { days },
        link: '/teacher/dashboard',
      });
    }
  }
  return out;
}

async function forParent(user: JWTPayload): Promise<AppNotification[]> {
  const out = await unreadMessages(user.userId, '/parent/messages');
  const ids = await getParentChildIds(user.userId);
  if (ids.length === 0) return out;

  const [alerts, notes] = await Promise.all([
    prisma.accuracyAlert.count({ where: { studentId: { in: ids }, resolved: false } }),
    prisma.teacherNote.count({ where: { studentId: { in: ids }, createdAt: { gte: addDays(todayDate(), -7) } } }),
  ]);
  if (alerts > 0) {
    out.push({ id: 'open_alerts', type: 'open_alerts', severity: 'critical', params: { count: alerts }, link: '/parent/dashboard' });
  }
  if (notes > 0) {
    out.push({ id: 'new_teacher_notes', type: 'new_teacher_notes', severity: 'info', params: { count: notes }, link: '/parent/dashboard' });
  }
  const inactive = await studentsWithoutLog(ids, addDays(todayDate(), -1));
  if (inactive.length > 0) {
    out.push({
      id: 'inactive_students',
      type: 'inactive_students',
      severity: 'warning',
      params: { count: inactive.length, names: inactive.map((s) => s.username) },
      link: '/parent/dashboard',
    });
  }
  return out;
}

export async function getNotifications(user: JWTPayload): Promise<AppNotification[]> {
  switch (user.role) {
    case UserRole.STUDENT:
      return forStudent(user);
    case UserRole.TEACHER:
      return forTeacher(user);
    case UserRole.PARENT:
      return forParent(user);
    default:
      return unreadMessages(user.userId, '/messages');
  }
}
