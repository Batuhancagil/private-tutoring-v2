import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { hashPassword, validatePassword, JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';

const resetSchema = z.object({
  newPassword: z.string().min(1, 'New password is required'),
});

/**
 * POST /api/teacher/users/[id]/reset-password
 * A teacher sets a new password for one of their own students or parents.
 * Body: { newPassword }
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const segments = request.nextUrl.pathname.split('/');
    // .../users/{id}/reset-password
    const targetId = segments[segments.length - 2];

    const body = await request.json();
    const { newPassword } = resetSchema.parse(body);

    const target = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true, teacherId: true },
    });

    // Tenant isolation: only students/parents that belong to this teacher
    if (
      !target ||
      (target.role !== UserRole.STUDENT && target.role !== UserRole.PARENT) ||
      target.teacherId !== user.userId
    ) {
      return NextResponse.json({ error: 'User not found or access denied' }, { status: 404 });
    }

    const validation = validatePassword(newPassword);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Password does not meet requirements', details: validation.errors },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: target.id },
      data: { password: await hashPassword(newPassword) },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }
    logApiError('[TeacherResetPassword]', 'Failed to reset password', error, request);
    return NextResponse.json({ error: 'Failed to reset password' }, { status: 500 });
  }
}

export const POST = withRole(UserRole.TEACHER, POSTHandler);
