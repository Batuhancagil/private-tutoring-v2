import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';

/** True when `studentId` is a student of `teacherId` (tenant isolation). */
export async function teacherOwnsStudent(teacherId: string, studentId: string): Promise<boolean> {
  const student = await prisma.user.findFirst({
    where: { id: studentId, role: UserRole.STUDENT, teacherId },
    select: { id: true },
  });
  return !!student;
}

/** Student ids linked to a parent. */
export async function getParentChildIds(parentId: string): Promise<string[]> {
  const links = await prisma.parentStudent.findMany({
    where: { parentId },
    select: { studentId: true },
  });
  return links.map((l) => l.studentId);
}

/** Read the dynamic `[name]` segment that sits right after `after` in the path. */
export function pathParam(pathname: string, after: string): string | null {
  const parts = pathname.split('/').filter(Boolean);
  const idx = parts.indexOf(after);
  return idx >= 0 && idx + 1 < parts.length ? decodeURIComponent(parts[idx + 1]) : null;
}
