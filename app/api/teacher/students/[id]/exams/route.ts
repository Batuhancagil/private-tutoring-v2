import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam, teacherOwnsStudent } from '@/lib/student-access';
import { checkExamInput, createExam, listExams, mockExamInputSchema } from '@/lib/mock-exam-service';

/** GET /api/teacher/students/[id]/exams */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const studentId = pathParam(request.nextUrl.pathname, 'students');
    if (!studentId || !(await teacherOwnsStudent(user.userId, studentId))) {
      return NextResponse.json({ error: 'Student not found or access denied' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: await listExams(studentId) });
  } catch (error) {
    logApiError('[TeacherStudentExamsGet]', 'Failed to fetch exams', error, request);
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

/** POST /api/teacher/students/[id]/exams - teacher records an exam for a student */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const studentId = pathParam(request.nextUrl.pathname, 'students');
    if (!studentId || !(await teacherOwnsStudent(user.userId, studentId))) {
      return NextResponse.json({ error: 'Student not found or access denied' }, { status: 404 });
    }
    const input = mockExamInputSchema.parse(await request.json());
    const problem = checkExamInput(input);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    const exam = await createExam(studentId, user.userId, input);
    return NextResponse.json({ success: true, data: exam }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    logApiError('[TeacherStudentExamsPost]', 'Failed to create exam', error, request);
    return NextResponse.json({ error: 'Failed to create exam' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.TEACHER, GETHandler);
export const POST = withRole(UserRole.TEACHER, POSTHandler);
