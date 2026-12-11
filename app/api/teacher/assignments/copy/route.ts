import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { teacherOwnsStudent } from '@/lib/student-access';
import { assignmentsToItems, buildAssignmentRows, getOwnedStudentIds } from '@/lib/template-service';
import { parseDateOnly, todayDate } from '@/lib/date-utils';
import { invalidateDualMetricsCache } from '@/lib/progress-calculator';

const copySchema = z.object({
  fromStudentId: z.string().min(1),
  toStudentIds: z.array(z.string().min(1)).min(1).max(200),
  startDate: z.string().min(1), // where the copied plan starts for the targets
  includePast: z.boolean().default(false), // default: only current and upcoming assignments
});

/**
 * POST /api/teacher/assignments/copy
 * Copies one student's plan to other students, keeping the relative spacing.
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const input = copySchema.parse(await request.json());
    try {
      parseDateOnly(input.startDate);
    } catch {
      return NextResponse.json({ error: 'Invalid date format. Expected YYYY-MM-DD' }, { status: 400 });
    }
    if (!(await teacherOwnsStudent(user.userId, input.fromStudentId))) {
      return NextResponse.json({ error: 'Source student not found or access denied' }, { status: 404 });
    }
    const targets = input.toStudentIds.filter((id) => id !== input.fromStudentId);
    const owned = await getOwnedStudentIds(user.userId, targets);
    const denied = targets.filter((id) => !owned.has(id));
    if (denied.length || owned.size === 0) {
      return NextResponse.json({ error: 'Student not found or access denied', details: denied }, { status: 403 });
    }

    const source = await prisma.assignment.findMany({ where: { studentId: input.fromStudentId } });
    const items = assignmentsToItems(source, input.includePast ? undefined : todayDate());
    if (items.length === 0) {
      return NextResponse.json({ error: 'The source student has no assignments to copy' }, { status: 400 });
    }

    const rows = Array.from(owned).flatMap((id) => buildAssignmentRows(id, input.startDate, items));
    const result = await prisma.assignment.createMany({ data: rows });
    owned.forEach((id) => invalidateDualMetricsCache(id));

    return NextResponse.json(
      { success: true, data: { created: result.count, students: owned.size } },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    logApiError('[AssignmentCopy]', 'Failed to copy assignments', error, request);
    return NextResponse.json({ error: 'Failed to copy assignments' }, { status: 500 });
  }
}

export const POST = withRole(UserRole.TEACHER, POSTHandler);
