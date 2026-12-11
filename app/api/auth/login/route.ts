import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, generateToken } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { trackPerformance } from '@/lib/performance-monitor';
import { checkSubscriptionAccess } from '@/lib/auth-helpers';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import { rateLimit, resetRateLimit, getClientIp } from '@/lib/rate-limit';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_IP_LIMIT = 30; // attempts per IP per window
const LOGIN_USER_LIMIT = 10; // attempts per username per window

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  const endpoint = request.nextUrl.pathname;
  const method = request.method;
  let statusCode = 500;

  try {
    const body = await request.json();
    const { username, password } = loginSchema.parse(body);

    // Brute-force protection: limit attempts per IP and per username
    const ip = getClientIp(request.headers);
    const userKey = `login:user:${username.toLowerCase()}`;
    const ipLimit = rateLimit(`login:ip:${ip}`, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS);
    const userLimit = rateLimit(userKey, LOGIN_USER_LIMIT, LOGIN_WINDOW_MS);
    if (!ipLimit.allowed || !userLimit.allowed) {
      statusCode = 429;
      trackPerformance(endpoint, method, Date.now() - startTime, statusCode);
      const retryAfter = Math.max(ipLimit.retryAfterSeconds, userLimit.retryAfterSeconds);
      return NextResponse.json(
        {
          error: 'Çok fazla giriş denemesi. Lütfen biraz sonra tekrar deneyin.',
          code: 'RATE_LIMITED',
          retryAfterSeconds: retryAfter,
        },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    // Find user by username
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      statusCode = 401;
      const responseTime = Date.now() - startTime;
      trackPerformance(endpoint, method, responseTime, statusCode);
      logApiError('Login', 'Authentication failed - user not found', new Error('User not found'), request);
      return NextResponse.json(
        { error: 'Kullanıcı adı veya şifre hatalı' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password);

    if (!isValidPassword) {
      statusCode = 401;
      const responseTime = Date.now() - startTime;
      trackPerformance(endpoint, method, responseTime, statusCode);
      logApiError('Login', `Authentication failed for username: ${username}`, new Error('Invalid password'), request);
      return NextResponse.json(
        { error: 'Kullanıcı adı veya şifre hatalı' },
        { status: 401 }
      );
    }

    // Check subscription status for teachers
    if (user.role === UserRole.TEACHER) {
      const userPayload = {
        userId: user.id,
        username: user.username,
        role: user.role,
        teacherId: user.teacherId,
      };
      
      const hasActiveSubscription = await checkSubscriptionAccess(userPayload);
      
      if (!hasActiveSubscription) {
        statusCode = 403;
        const responseTime = Date.now() - startTime;
        trackPerformance(endpoint, method, responseTime, statusCode);
        logApiError('Login', 'Subscription expired', new Error('Subscription expired'), request);
        return NextResponse.json(
          { 
            error: 'Aboneliğin süresi doldu',
            code: 'SUBSCRIPTION_EXPIRED',
            redirect: '/subscription-expired'
          },
          { status: 403 }
        );
      }
    }

    // Successful login clears the per-username counter
    resetRateLimit(userKey);

    // Generate JWT token
    const token = await generateToken({
      userId: user.id,
      username: user.username,
      role: user.role,
      teacherId: user.teacherId,
    });

    // Create response with token in httpOnly cookie
    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          teacherId: user.teacherId,
        },
      },
      { status: 200 }
    );

    // Set httpOnly cookie for security
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    });

    statusCode = response.status;
    const responseTime = Date.now() - startTime;
    trackPerformance(endpoint, method, responseTime, statusCode);
    return response;
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    if (error instanceof z.ZodError) {
      statusCode = 400;
      trackPerformance(endpoint, method, responseTime, statusCode);
      logApiError('Login', 'Validation error', error, request);
      return NextResponse.json(
        { error: 'Geçersiz istek verisi', details: error.errors },
        { status: 400 }
      );
    }

    statusCode = 500;
    trackPerformance(endpoint, method, responseTime, statusCode);
    logApiError('Login', 'Internal server error during login', error, request);
    return NextResponse.json(
      { error: 'Sunucu hatası' },
      { status: 500 }
    );
  }
}

