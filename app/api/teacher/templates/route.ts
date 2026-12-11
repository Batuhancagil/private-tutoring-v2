import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { findInaccessibleItems, serializeTemplate, templateInclude, templateInputSchema } from '@/lib/template-service';

/** GET /api/teacher/templates - the teacher's assignment templates */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  try {
    const templates = await prisma.assignmentTemplate.findMany({
      where: { teacherId: user.userId },
      include: templateInclude,
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: templates.map(serializeTemplate) });
  } catch (error) {
    logApiError('[TemplatesGet]', 'Failed to fetch templates', error, request);
    return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 });
  }
}

/** POST /api/teacher/templates - create a template */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const input = templateInputSchema.parse(await request.json());
    const bad = await findInaccessibleItems(user.userId, input.items);
    if (bad.length) {
      return NextResponse.json({ error: 'Topic or resource not found or access denied', details: bad }, { status: 403 });
    }
    const template = await prisma.assignmentTemplate.create({
      data: {
        teacherId: user.userId,
        name: input.name,
        description: input.description ?? null,
        items: {
          create: input.items.map((item, order) => ({ ...item, resourceId: item.resourceId ?? null, order })),
        },
      },
      include: templateInclude,
    });
    return NextResponse.json({ success: true, data: serializeTemplate(template) }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    logApiError('[TemplatesPost]', 'Failed to create template', error, request);
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
  }
}

export const GET = withRole(UserRole.TEACHER, GETHandler);
export const POST = withRole(UserRole.TEACHER, POSTHandler);
