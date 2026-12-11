import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { pathParam } from '@/lib/student-access';
import { findInaccessibleItems, serializeTemplate, templateInclude, templateInputSchema } from '@/lib/template-service';

function templateId(request: NextRequest) {
  return pathParam(request.nextUrl.pathname, 'templates');
}

/** GET /api/teacher/templates/[templateId] */
async function GETHandler(request: NextRequest, user: JWTPayload) {
  const template = await prisma.assignmentTemplate.findFirst({
    where: { id: templateId(request) ?? '', teacherId: user.userId },
    include: templateInclude,
  });
  if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  return NextResponse.json({ success: true, data: serializeTemplate(template) });
}

/** PUT /api/teacher/templates/[templateId] - replace name, description and items */
async function PUTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const id = templateId(request) ?? '';
    const existing = await prisma.assignmentTemplate.findFirst({ where: { id, teacherId: user.userId } });
    if (!existing) return NextResponse.json({ error: 'Template not found' }, { status: 404 });

    const input = templateInputSchema.parse(await request.json());
    const bad = await findInaccessibleItems(user.userId, input.items);
    if (bad.length) {
      return NextResponse.json({ error: 'Topic or resource not found or access denied', details: bad }, { status: 403 });
    }
    const template = await prisma.$transaction(async (tx) => {
      await tx.assignmentTemplateItem.deleteMany({ where: { templateId: id } });
      return tx.assignmentTemplate.update({
        where: { id },
        data: {
          name: input.name,
          description: input.description ?? null,
          items: {
            create: input.items.map((item, order) => ({ ...item, resourceId: item.resourceId ?? null, order })),
          },
        },
        include: templateInclude,
      });
    });
    return NextResponse.json({ success: true, data: serializeTemplate(template) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    logApiError('[TemplatePut]', 'Failed to update template', error, request);
    return NextResponse.json({ error: 'Failed to update template' }, { status: 500 });
  }
}

/** DELETE /api/teacher/templates/[templateId] */
async function DELETEHandler(request: NextRequest, user: JWTPayload) {
  const result = await prisma.assignmentTemplate.deleteMany({
    where: { id: templateId(request) ?? '', teacherId: user.userId },
  });
  if (result.count === 0) return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}

export const GET = withRole(UserRole.TEACHER, GETHandler);
export const PUT = withRole(UserRole.TEACHER, PUTHandler);
export const DELETE = withRole(UserRole.TEACHER, DELETEHandler);
