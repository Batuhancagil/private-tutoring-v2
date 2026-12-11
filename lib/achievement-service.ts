import { prisma } from '@/lib/prisma';
import { computeAchievements } from '@/lib/achievements';
import { todayDate } from '@/lib/date-utils';

export async function getStudentAchievements(studentId: string) {
  const logs = await prisma.progressLog.findMany({
    where: { studentId },
    select: { date: true, rightCount: true, wrongCount: true, emptyCount: true, bonusCount: true },
  });
  return computeAchievements(logs, todayDate());
}
