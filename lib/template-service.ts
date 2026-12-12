import { UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEndDate } from '@/lib/utils';
import { addDays, parseDateOnly, calendarDayOf, toISODate } from '@/lib/date-utils';

export const templateInclude = {
  items: {
    include: { topic: { select: { id: true, name: true, lesson: { select: { id: true, name: true } } } } },
  },
};

export const templateItemSchema = z.object({
  topicId: z.string().min(1),
  resourceId: z.string().min(1).optional().nullable(),
  questionCount: z.number().int().min(1).max(100000),
  dailyTarget: z.number().int().min(1).max(10000).default(100),
  examMode: z.boolean().default(false),
  offsetDays: z.number().int().min(0).max(730).default(0),
});

export const templateInputSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  description: z.string().max(2000).optional().nullable(),
  items: z.array(templateItemSchema).min(1, 'At least one item is required').max(200),
});

export type TemplateInput = z.infer<typeof templateInputSchema>;
export type TemplateItemInput = z.infer<typeof templateItemSchema>;

/** Topics/resources the teacher may use: global ones or their own. Returns ids that are NOT accessible. */
export async function findInaccessibleItems(
  teacherId: string,
  items: { topicId: string; resourceId?: string | null }[]
): Promise<string[]> {
  const topicIds = Array.from(new Set(items.map((i) => i.topicId)));
  const topics = await prisma.topic.findMany({
    where: {
      id: { in: topicIds },
      lesson: { OR: [{ teacherId }, { teacherId: null }] },
    },
    select: { id: true },
  });
  const okTopics = new Set(topics.map((t) => t.id));
  const missing: string[] = topicIds.filter((id) => !okTopics.has(id));

  const resourcePairs = items.filter((i) => i.resourceId);
  if (resourcePairs.length) {
    const resources = await prisma.resource.findMany({
      where: { id: { in: resourcePairs.map((i) => i.resourceId as string) } },
      select: { id: true, topicId: true },
    });
    const byId = new Map(resources.map((r) => [r.id, r.topicId]));
    for (const i of resourcePairs) {
      if (byId.get(i.resourceId as string) !== i.topicId) missing.push(i.resourceId as string);
    }
  }
  return missing;
}

export async function getOwnedStudentIds(teacherId: string, studentIds: string[]): Promise<Set<string>> {
  const students = await prisma.user.findMany({
    where: { id: { in: studentIds }, teacherId, role: UserRole.STUDENT },
    select: { id: true },
  });
  return new Set(students.map((s) => s.id));
}

export function serializeTemplate(t: {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: {
    id: string;
    topicId: string;
    resourceId: string | null;
    questionCount: number;
    dailyTarget: number;
    examMode: boolean;
    offsetDays: number;
    order: number;
    topic?: { id: string; name: string; lesson: { id: string; name: string } } | null;
  }[];
}) {
  const items = [...t.items].sort((a, b) => a.order - b.order);
  const lastDay = items.reduce((max, i) => {
    const days = Math.max(1, Math.ceil(i.questionCount / Math.max(1, i.dailyTarget)));
    return Math.max(max, i.offsetDays + days);
  }, 0);
  return { ...t, items, durationDays: lastDay };
}

/**
 * Build assignment rows for a list of items starting at `startDate` (YYYY-MM-DD).
 * Each item starts at startDate + offsetDays.
 */
export function buildAssignmentRows(
  studentId: string,
  startDate: string,
  items: TemplateItemInput[]
) {
  const base = parseDateOnly(startDate);
  return items.map((item) => {
    const start = addDays(base, item.offsetDays);
    return {
      studentId,
      topicId: item.topicId,
      resourceId: item.resourceId ?? null,
      startDate: start,
      endDate: calculateEndDate(start, item.questionCount, item.dailyTarget),
      questionCount: item.questionCount,
      dailyTarget: item.dailyTarget,
      examMode: item.examMode,
    };
  });
}

/**
 * Turn a student's assignments into template items, relative to the earliest start.
 * Only assignments that end on/after `fromDate` are included (when given).
 */
export function assignmentsToItems(
  assignments: {
    topicId: string;
    resourceId: string | null;
    startDate: Date;
    questionCount: number;
    dailyTarget: number;
    examMode: boolean;
    endDate: Date;
  }[],
  fromDate?: Date
): TemplateItemInput[] {
  const relevant = assignments
    .filter((a) => !fromDate || calendarDayOf(a.endDate) >= fromDate)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  if (relevant.length === 0) return [];
  const origin = parseDateOnly(toISODate(calendarDayOf(relevant[0].startDate)));
  const DAY = 24 * 60 * 60 * 1000;
  return relevant.map((a) => ({
    topicId: a.topicId,
    resourceId: a.resourceId,
    questionCount: a.questionCount,
    dailyTarget: a.dailyTarget,
    examMode: a.examMode,
    offsetDays: Math.round((calendarDayOf(a.startDate).getTime() - origin.getTime()) / DAY),
  }));
}
