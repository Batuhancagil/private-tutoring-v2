import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { withAuth } from '@/lib/api-helpers';
import { hashPassword, verifyPassword, validatePassword, JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { rateLimit } from '@/lib/rate-limit';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(1, 'New password is required'),
});

/**
 * POST /api/auth/change-password
 * Any signed-in user changes their own password.
 * Body: { currentPassword, newPassword }
 */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const limit = rateLimit(`change-password:${user.userId}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again later.', code: 'RATE_LIMITED' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    const dbUser = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { id: true, password: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const currentOk = await verifyPassword(currentPassword, dbUser.password);
    if (!currentOk) {
      return NextResponse.json(
        { error: 'Current password is incorrect', code: 'INVALID_CURRENT_PASSWORD' },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'New password must be different from the current password', code: 'SAME_PASSWORD' },
        { status: 400 }
      );
    }

    const validation = validatePassword(newPassword);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Password does not meet requirements', details: validation.errors },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: dbUser.id },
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
    logApiError('[ChangePassword]', 'Failed to change password', error, request);
    return NextResponse.json({ error: 'Failed to change password' }, { status: 500 });
  }
}

export const POST = withAuth(POSTHandler);
