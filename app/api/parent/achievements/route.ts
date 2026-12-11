import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { getParentChildIds } from '@/lib/student-access';
import { getStudentAchievements } from '@/lib/achievement-service';

/** GET /api/parent/achievements - streaks and badges for each child */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const ids = await getParentChildIds(user.userId);
    const children = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, username: true } });
    const data = await Promise.all(
      children.map(async (child) => ({ child, achievements: await getStudentAchievements(child.id) }))
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    logApiError('[ParentAchievements]', 'Failed to compute achievements', error, request);
    return NextResponse.json({ error: 'Failed to compute achievements' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.PARENT, GETHandler);
