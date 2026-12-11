import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam, teacherOwnsStudent } from '@/lib/student-access';
import { getStudentAchievements } from '@/lib/achievement-service';

/** GET /api/teacher/students/[id]/achievements */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const studentId = pathParam(request.nextUrl.pathname, 'students');
    if (!studentId || !(await teacherOwnsStudent(user.userId, studentId))) {
      return NextResponse.json({ error: 'Student not found or access denied' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: await getStudentAchievements(studentId) });
  } catch (error) {
    logApiError('[TeacherStudentAchievements]', 'Failed to compute achievements', error, request);
    return NextResponse.json({ error: 'Failed to compute achievements' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.TEACHER, GETHandler);
