import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-helpers';
import { isAiEnabled } from '@/lib/ai/client';

/** GET /api/ai/status - whether AI features are configured on this server */
async function GETHandler() {
  return NextResponse.json({ success: true, data: { enabled: isAiEnabled() } });
}

export const GET = withAuth(GETHandler);
