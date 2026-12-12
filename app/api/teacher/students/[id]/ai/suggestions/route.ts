import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam, teacherOwnsStudent } from '@/lib/student-access';
import { buildStudentContext, buildTopicCatalog } from '@/lib/ai/student-context';
import { generateAssignmentSuggestions } from '@/lib/ai/assignment-suggestions';
import { aiErrorResponse, checkAiRateLimit } from '@/lib/ai/http';

/**
 * POST /api/teacher/students/[id]/ai/suggestions
 * Drafts assignment suggestions with AI. Nothing is saved: the teacher
 * reviews them and applies the ones they approve via ./apply.
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const studentId = pathParam(request.nextUrl.pathname, 'students') ?? '';
    if (!(await teacherOwnsStudent(user.userId, studentId))) {
      return NextResponse.json({ error: 'Öğrenci bulunamadı' }, { status: 404 });
    }
    const limited = checkAiRateLimit(user.userId);
    if (limited) return limited;

    const [context, catalog] = await Promise.all([
      buildStudentContext(studentId),
      buildTopicCatalog(user.userId),
    ]);
    if (!context) return NextResponse.json({ error: 'Öğrenci bulunamadı' }, { status: 404 });
    if (catalog.length === 0) {
      return NextResponse.json({ error: 'Önce kaynaklar sayfasından ders ve konu ekleyin.' }, { status: 400 });
    }

    const result = await generateAssignmentSuggestions(context, catalog);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const mapped = aiErrorResponse(error);
    if (mapped) return mapped;
    logApiError('[AiSuggestions]', 'Failed to generate suggestions', error, request);
    return NextResponse.json({ error: 'Öneriler oluşturulamadı' }, { status: 500 });
  }
}

export const POST = withRole(UserRole.TEACHER, POSTHandler);
