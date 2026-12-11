import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { checkExamInput, createExam, listExams, mockExamInputSchema } from '@/lib/mock-exam-service';

/** GET /api/student/exams - the signed-in student's mock exams, oldest first */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const exams = await listExams(user.userId);
    return NextResponse.json({ success: true, data: exams });
  } catch (error) {
    logApiError('[StudentExamsGet]', 'Failed to fetch exams', error, request);
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

/** POST /api/student/exams - record a mock exam */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const input = mockExamInputSchema.parse(await request.json());
    const problem = checkExamInput(input);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    const exam = await createExam(user.userId, user.userId, input);
    return NextResponse.json({ success: true, data: exam }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    logApiError('[StudentExamsPost]', 'Failed to create exam', error, request);
    return NextResponse.json({ error: 'Failed to create exam' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.STUDENT, GETHandler);
export const POST = withRole(UserRole.STUDENT, POSTHandler);
