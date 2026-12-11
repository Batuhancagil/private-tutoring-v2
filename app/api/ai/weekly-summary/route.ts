import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { withAuth } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { getParentChildIds, teacherOwnsStudent } from '@/lib/student-access';
import { buildStudentContext } from '@/lib/ai/student-context';
import { generateWeeklySummary, SummaryAudience } from '@/lib/ai/weekly-summary';
import { aiErrorResponse, checkAiRateLimit } from '@/lib/ai/http';
import { getCachedSummary, setCachedSummary } from '@/lib/ai/summary-cache';

const bodySchema = z.object({
  studentId: z.string().min(1).optional(),
  refresh: z.boolean().optional(),
});

async function resolveAccess(user: JWTPayload, studentId: string | undefined): Promise<{ studentId: string; audience: SummaryAudience } | null> {
  if (user.role === UserRole.STUDENT) return { studentId: user.userId, audience: 'student' };
  if (!studentId) return null;
  if (user.role === UserRole.TEACHER) {
    return (await teacherOwnsStudent(user.userId, studentId)) ? { studentId, audience: 'teacher' } : null;
  }
  if (user.role === UserRole.PARENT) {
    return (await getParentChildIds(user.userId)).includes(studentId) ? { studentId, audience: 'parent' } : null;
  }
  return null;
}

/**
 * POST /api/ai/weekly-summary  { studentId?, refresh? }
 * AI-written weekly summary for the teacher, a parent, or the student themself.
 * Cached for a few hours per student, audience and day.
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const body = bodySchema.parse(await request.json().catch(() => ({})));
    const access = await resolveAccess(user, body.studentId);
    if (!access) return NextResponse.json({ error: 'Öğrenci bulunamadı' }, { status: 404 });

    if (!body.refresh) {
      const cached = getCachedSummary(access.studentId, access.audience);
      if (cached) return NextResponse.json({ success: true, data: { ...cached, cached: true } });
    }

    const limited = checkAiRateLimit(user.userId);
    if (limited) return limited;

    const context = await buildStudentContext(access.studentId);
    if (!context) return NextResponse.json({ error: 'Öğrenci bulunamadı' }, { status: 404 });

    const summary = await generateWeeklySummary(context, access.audience);
    const entry = setCachedSummary(access.studentId, access.audience, summary);
    return NextResponse.json({ success: true, data: { ...entry, cached: false } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Geçersiz istek verisi' }, { status: 400 });
    }
    const mapped = aiErrorResponse(error);
    if (mapped) return mapped;
    logApiError('[AiWeeklySummary]', 'Failed to generate summary', error, request);
    return NextResponse.json({ error: 'Haftalık özet oluşturulamadı' }, { status: 500 });
  }
}

export const POST = withAuth(POSTHandler);
