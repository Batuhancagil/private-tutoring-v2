import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { getParentChildIds } from '@/lib/student-access';
import { listExams } from '@/lib/mock-exam-service';

/** GET /api/parent/exams?studentId= - mock exams of the parent's children, grouped by child */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const childIds = await getParentChildIds(user.userId);
    const requested = request.nextUrl.searchParams.get('studentId');
    if (requested && !childIds.includes(requested)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    const ids = requested ? [requested] : childIds;
    const children = await prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, username: true },
    });
    const data = await Promise.all(
      children.map(async (child) => ({ child, exams: await listExams(child.id) }))
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    logApiError('[ParentExamsGet]', 'Failed to fetch exams', error, request);
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.PARENT, GETHandler);
