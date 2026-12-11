import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { UserRole } from '@prisma/client';
import { logApiError } from '@/lib/error-logger';
import { trackPerformance } from '@/lib/performance-monitor';
import { z } from 'zod';

const createLessonSchema = z.object({
  name: z.string().min(1, 'Lesson name is required'),
});

/**
 * GET /api/teacher/lessons
 * List all lessons for current teacher (includes global lessons)
 * Query params: ?scope=all|global|custom (default: all)
 */
async function GETHandler(request: NextRequest, user: any) {
  const startTime = Date.now();
  const endpoint = request.nextUrl.pathname;
  const method = request.method;
  let statusCode = 500;

  try {
    // Get scope filter from query params (default: 'all')
    const scope = request.nextUrl.searchParams.get('scope') || 'all';

    // Build where clause based on scope
    let whereClause: { teacherId?: string | null } | { OR: Array<{ teacherId: string | null }> } =
      {};

    if (scope === 'global') {
      // Only global lessons (teacherId=null)
      whereClause = { teacherId: null };
    } else if (scope === 'custom') {
      // Only custom lessons (teacherId=current teacher's ID)
      whereClause = { teacherId: user.userId };
    } else {
      // All lessons: both global (teacherId=null) and custom (teacherId=teacher's ID)
      whereClause = {
        OR: [
          { teacherId: null },
          { teacherId: user.userId },
        ],
      };
    }

    // Fetch lessons based on scope
    const lessons = await prisma.lesson.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        teacherId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    statusCode = 200;
    const responseTime = Date.now() - startTime;
    trackPerformance(endpoint, method, responseTime, statusCode);

    return NextResponse.json(
      {
        success: true,
        data: lessons,
      },
      { status: 200 }
    );
  } catch (error) {
    const responseTime = Date.now() - startTime;
    trackPerformance(endpoint, method, responseTime, statusCode);
    logApiError('[LessonList]', 'Failed to fetch lessons', error, request);
    return NextResponse.json(
      { error: 'Dersler alınamadı' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teacher/lessons
 * Create a new lesson (Teacher only)
 * Teachers can only create custom lessons (teacherId=their ID), not global lessons
 */
async function POSTHandler(request: NextRequest, user: any) {
  const startTime = Date.now();
  const endpoint = request.nextUrl.pathname;
  const method = request.method;
  let statusCode = 500;

  try {
    const body = await request.json();
    const { name } = createLessonSchema.parse(body);

    // Ensure Teachers cannot create global lessons (teacherId must be their ID, not null)
    // This is enforced by always setting teacherId to user.userId
    const lesson = await prisma.lesson.create({
      data: {
        name,
        teacherId: user.userId, // Tenant isolation: set to current teacher's ID (not null)
      },
      select: {
        id: true,
        name: true,
        teacherId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    statusCode = 200;
    const responseTime = Date.now() - startTime;
    trackPerformance(endpoint, method, responseTime, statusCode);

    return NextResponse.json(
      {
        success: true,
        data: lesson,
      },
      { status: 200 }
    );
  } catch (error) {
    const responseTime = Date.now() - startTime;
    trackPerformance(endpoint, method, responseTime, statusCode);

    if (error instanceof z.ZodError) {
      statusCode = 400;
      trackPerformance(endpoint, method, responseTime, statusCode);
      logApiError('[LessonCreation]', 'Validation error', error, request);
      return NextResponse.json(
        { error: 'Geçersiz istek verisi', details: error.errors },
        { status: 400 }
      );
    }

    statusCode = 500;
    trackPerformance(endpoint, method, responseTime, statusCode);
    logApiError('[LessonCreation]', 'Failed to create lesson', error, request);
    return NextResponse.json(
      { error: 'Ders oluşturulamadı' },
      { status: 500 }
    );
  }
}

// Export handlers with role-based access control
export const GET = withRole(UserRole.TEACHER, GETHandler);
export const POST = withRole(UserRole.TEACHER, POSTHandler);

