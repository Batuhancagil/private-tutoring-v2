import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { getNotifications } from '@/lib/notification-service';

/** GET /api/notifications - in-app notifications for the signed-in user */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const items = await getNotifications(user);
    return NextResponse.json(
      { success: true, data: { items, count: items.length } },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    logApiError('[Notifications]', 'Failed to load notifications', error, request);
    return NextResponse.json({ error: 'Failed to load notifications' }, { status: 500 });
  }
}

export const GET = withAuth(GETHandler);
