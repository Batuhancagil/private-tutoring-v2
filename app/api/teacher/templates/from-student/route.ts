import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { withRole } from '@/lib/api-helpers';
import { JWTPayload } from '@/lib/auth';
import { logApiError } from '@/lib/error-logger';
import { teacherOwnsStudent } from '@/lib/student-access';
import { assignmentsToItems, serializeTemplate, templateInclude } from '@/lib/template-service';
import { parseDateOnly } from '@/lib/date-utils';

const schema = z.object({
  studentId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional().nullable(),
  fromDate: z.string().optional(), // only assignments ending on/after this day
});

/** POST /api/teacher/templates/from-student - save a student's plan as a template */
async function POSTHandler(request: NextRequest, user: JWTPayload) {
  try {
    const input = schema.parse(await request.json());
    if (!(await teacherOwnsStudent(user.userId, input.studentId))) {
      return NextResponse.json({ error: 'Student not found or access denied' }, { status: 404 });
    }
    let fromDate: Date | undefined;
    if (input.fromDate) {
      try {
        fromDate = parseDateOnly(input.fromDate);
      } catch {
        return NextResponse.json({ error: 'Invalid date format. Expected YYYY-MM-DD' }, { status: 400 });
      }
    }
    const assignments = await prisma.assignment.findMany({ where: { studentId: input.studentId } });
    const items = assignmentsToItems(assignments, fromDate);
    if (items.length === 0) {
      return NextResponse.json({ error: 'The student has no assignments to save' }, { status: 400 });
    }
    const template = await prisma.assignmentTemplate.create({
      data: {
        teacherId: user.userId,
        name: input.name,
        description: input.description ?? null,
        items: { create: items.map((item, order) => ({ ...item, resourceId: item.resourceId ?? null, order })) },
      },
      include: templateInclude,
    });
    return NextResponse.json({ success: true, data: serializeTemplate(template) }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    logApiError('[TemplateFromStudent]', 'Failed to create template', error, request);
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
  }
}

export const POST = withRole(UserRole.TEACHER, POSTHandler);
