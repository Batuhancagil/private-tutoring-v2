import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam, teacherOwnsStudent } from '@/lib/student-access';
import { checkExamInput, mockExamInputSchema, updateExam } from '@/lib/mock-exam-service';

async function findExam(request: NextRequest, user: JWTPayload) {
  const studentId = pathParam(request.nextUrl.pathname, 'students');
  const examId = pathParam(request.nextUrl.pathname, 'exams');
  if (!studentId || !examId || !(await teacherOwnsStudent(user.userId, studentId))) return null;
  return prisma.mockExam.findFirst({ where: { id: examId, studentId }, select: { id: true } });
}

/** PUT /api/teacher/students/[id]/exams/[examId] */
async function PUTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const exam = await findExam(request, user);
    if (!exam) return NextResponse.json({ error: 'Deneme bulunamadı' }, { status: 404 });
    const input = mockExamInputSchema.parse(await request.json());
    const problem = checkExamInput(input);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    return NextResponse.json({ success: true, data: await updateExam(exam.id, input) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Geçersiz istek verisi', details: error.errors }, { status: 400 });
    }
    logApiError('[TeacherExamPut]', 'Failed to update exam', error, request);
    return NextResponse.json({ error: 'Deneme güncellenemedi' }, { status: 500 });
  }
}

/** DELETE /api/teacher/students/[id]/exams/[examId] */
async function DELETEHandler(request: NextRequest, user: JWTPayload) {
  try {
    const exam = await findExam(request, user);
    if (!exam) return NextResponse.json({ error: 'Deneme bulunamadı' }, { status: 404 });
    await prisma.mockExam.delete({ where: { id: exam.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    logApiError('[TeacherExamDelete]', 'Failed to delete exam', error, request);
    return NextResponse.json({ error: 'Deneme silinemedi' }, { status: 500 });
  }
}

export const PUT = withRole(UserRole.TEACHER, PUTHandler);
export const DELETE = withRole(UserRole.TEACHER, DELETEHandler);
