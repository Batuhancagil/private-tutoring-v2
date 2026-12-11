import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam } from '@/lib/student-access';
import { buildAssignmentRows, findInaccessibleItems, getOwnedStudentIds } from '@/lib/template-service';
import { parseDateOnly } from '@/lib/date-utils';
import { invalidateDualMetricsCache } from '@/lib/progress-calculator';

const applySchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1).max(200),
  startDate: z.string().min(1),
});

/**
 * POST /api/teacher/templates/[templateId]/apply
 * Creates the template's assignments for each student, starting at startDate.
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const id = pathParam(request.nextUrl.pathname, 'templates') ?? '';
    const template = await prisma.assignmentTemplate.findFirst({
      where: { id, teacherId: user.userId },
      include: { items: { orderBy: { order: 'asc' } } },
    });
    if (!template) return NextResponse.json({ error: 'Şablon bulunamadı' }, { status: 404 });

    const { studentIds, startDate } = applySchema.parse(await request.json());
    try {
      parseDateOnly(startDate);
    } catch {
      return NextResponse.json({ error: 'Geçersiz tarih biçimi. Beklenen: YYYY-AA-GG' }, { status: 400 });
    }

    const owned = await getOwnedStudentIds(user.userId, studentIds);
    const denied = studentIds.filter((s) => !owned.has(s));
    if (denied.length) {
      return NextResponse.json({ error: 'Öğrenci bulunamadı veya erişim yok', details: denied }, { status: 403 });
    }

    // Topics may have been deleted/hidden since the template was saved
    const bad = await findInaccessibleItems(user.userId, template.items);
    if (bad.length) {
      return NextResponse.json({ error: 'Şablon artık erişilemeyen konu veya kaynaklar içeriyor', details: bad }, { status: 409 });
    }

    const rows = Array.from(owned).flatMap((studentId) => buildAssignmentRows(studentId, startDate, template.items));
    const result = await prisma.assignment.createMany({ data: rows });
    owned.forEach((studentId) => invalidateDualMetricsCache(studentId));

    return NextResponse.json(
      { success: true, data: { created: result.count, students: owned.size } },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Geçersiz istek verisi', details: error.errors }, { status: 400 });
    }
    logApiError('[TemplateApply]', 'Failed to apply template', error, request);
    return NextResponse.json({ error: 'Şablon uygulanamadı' }, { status: 500 });
  }
}

export const POST = withRole(UserRole.TEACHER, POSTHandler);
