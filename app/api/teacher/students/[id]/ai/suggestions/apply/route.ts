import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam, teacherOwnsStudent } from '@/lib/student-access';
import { buildAssignmentRows, findInaccessibleItems, templateItemSchema } from '@/lib/template-service';
import { parseDateOnly } from '@/lib/date-utils';
import { invalidateDualMetricsCache } from '@/lib/progress-calculator';

const applySchema = z.object({
  startDate: z.string().min(1),
  items: z.array(templateItemSchema).min(1).max(20),
});

/**
 * POST /api/teacher/students/[id]/ai/suggestions/apply
 * Creates the assignments the teacher approved (possibly edited).
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const studentId = pathParam(request.nextUrl.pathname, 'students') ?? '';
    if (!(await teacherOwnsStudent(user.userId, studentId))) {
      return NextResponse.json({ error: 'Öğrenci bulunamadı' }, { status: 404 });
    }
    const { startDate, items } = applySchema.parse(await request.json());
    try {
      parseDateOnly(startDate);
    } catch {
      return NextResponse.json({ error: 'Geçersiz tarih biçimi. Beklenen: YYYY-AA-GG' }, { status: 400 });
    }
    const bad = await findInaccessibleItems(user.userId, items);
    if (bad.length) {
      return NextResponse.json({ error: 'Erişilemeyen konu veya kaynak', details: bad }, { status: 403 });
    }
    const result = await prisma.assignment.createMany({ data: buildAssignmentRows(studentId, startDate, items) });
    invalidateDualMetricsCache(studentId);
    return NextResponse.json({ success: true, data: { created: result.count } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Geçersiz istek verisi', details: error.errors }, { status: 400 });
    }
    logApiError('[AiSuggestionsApply]', 'Failed to create assignments', error, request);
    return NextResponse.json({ error: 'Ödevler oluşturulamadı' }, { status: 500 });
  }
}

export const POST = withRole(UserRole.TEACHER, POSTHandler);
