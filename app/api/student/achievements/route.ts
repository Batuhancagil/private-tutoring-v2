import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { getStudentAchievements } from '@/lib/achievement-service';

/** GET /api/student/achievements - streaks and badges of the signed-in student */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    return NextResponse.json({ success: true, data: await getStudentAchievements(user.userId) });
  } catch (error) {
    logApiError('[StudentAchievements]', 'Failed to compute achievements', error, request);
    return NextResponse.json({ error: 'Failed to compute achievements' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.STUDENT, GETHandler);
