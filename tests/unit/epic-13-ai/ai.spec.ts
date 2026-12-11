/**
 * @jest-environment node
 */
import type Anthropic from '@anthropic-ai/sdk';
import { NextRequest } from 'next/server';
import { sanitizeSuggestions, generateAssignmentSuggestions } from '@/lib/ai/assignment-suggestions';
import { generateWeeklySummary } from '@/lib/ai/weekly-summary';
import { __setAiClient, AiDisabledError, AiRefusalError, isAiEnabled } from '@/lib/ai/client';
import { __clearSummaryCache } from '@/lib/ai/summary-cache';
import { __resetAllRateLimits } from '@/lib/rate-limit';
import type { StudentContext, TopicCatalog } from '@/lib/ai/student-context';

jest.mock('@/lib/prisma', () => ({ prisma: {} }));
jest.mock('@/lib/api-helpers', () => ({
  withAuth: (handler: unknown) => handler,
  withRole: (_role: unknown, handler: unknown) => handler,
}));
jest.mock('@/lib/student-access', () => ({
  teacherOwnsStudent: jest.fn(async (teacherId: string, studentId: string) => teacherId === 't1' && studentId === 's1'),
  getParentChildIds: jest.fn(async (parentId: string) => (parentId === 'p1' ? ['s1'] : [])),
  pathParam: jest.requireActual('@/lib/student-access').pathParam,
}));
jest.mock('@/lib/ai/student-context', () => ({
  buildStudentContext: jest.fn(async () => ({ ...context })),
  buildTopicCatalog: jest.fn(async () => catalog),
}));

const catalog: TopicCatalog = [
  { topicId: 'tA', lesson: 'Matematik', topic: 'Türev', resources: [{ resourceId: 'rA', name: 'Kitap', questionCount: 500 }] },
  { topicId: 'tB', lesson: 'Fizik', topic: 'Kuvvet', resources: [] },
];

const context = {
  student: 'ali',
  today: '2026-12-11',
  teacherId: 't1',
  streak: { current: 3, longest: 5, loggedToday: true, last7DaysQuestions: 300, last7DaysAccuracy: 64 },
  topics: [],
  assignments: [],
  dailyLast: [],
  periodDays: 28,
  mockExams: [],
} as unknown as StudentContext;

type CreateArgs = Record<string, unknown>;
function fakeClient(response: Record<string, unknown>) {
  const calls: CreateArgs[] = [];
  const handler = async (args: CreateArgs) => {
    calls.push(args);
    return response;
  };
  const client = { beta: { messages: { parse: handler, create: handler } } } as unknown as Anthropic;
  return { client, calls };
}

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  __clearSummaryCache();
  __resetAllRateLimits();
});
afterEach(() => {
  __setAiClient(null);
});

describe('sanitizeSuggestions', () => {
  test('drops unknown topics and foreign resources, dedupes and clamps', () => {
    const out = sanitizeSuggestions(
      {
        overview: 'Genel',
        suggestions: [
          { topicId: 'tA', resourceId: 'rA', questionCount: 99999, dailyTarget: 0, offsetDays: -3, examMode: false, reason: 'a' },
          { topicId: 'tA', resourceId: 'rA', questionCount: 100, dailyTarget: 50, offsetDays: 0, examMode: false, reason: 'dup' },
          { topicId: 'tX', resourceId: null, questionCount: 100, dailyTarget: 50, offsetDays: 0, examMode: false, reason: 'unknown' },
          { topicId: 'tB', resourceId: 'rA', questionCount: 120, dailyTarget: 40, offsetDays: 2, examMode: true, reason: 'b' },
        ],
      },
      catalog
    );
    expect(out.suggestions).toHaveLength(2);
    expect(out.suggestions[0]).toMatchObject({ topicId: 'tA', resourceId: 'rA', resourceName: 'Kitap', questionCount: 5000, dailyTarget: 1, offsetDays: 0 });
    // rA belongs to tA, so it is removed from the tB suggestion
    expect(out.suggestions[1]).toMatchObject({ topicId: 'tB', resourceId: null, examMode: true, lesson: 'Fizik' });
  });
});

describe('AI calls', () => {
  test('disabled without an API key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(isAiEnabled()).toBe(false);
    await expect(generateWeeklySummary(context, 'teacher')).rejects.toBeInstanceOf(AiDisabledError);
  });

  test('suggestions request uses the model, fallbacks and structured output, and strips teacherId', async () => {
    const { client, calls } = fakeClient({
      stop_reason: 'end_turn',
      parsed_output: {
        overview: 'Türevde zorlanıyor',
        suggestions: [{ topicId: 'tA', resourceId: null, questionCount: 200, dailyTarget: 50, offsetDays: 0, examMode: false, reason: 'Doğruluk düşük' }],
      },
    });
    __setAiClient(client);
    const result = await generateAssignmentSuggestions(context, catalog);
    expect(result.suggestions).toHaveLength(1);
    const args = calls[0];
    expect(args.model).toBe('claude-opus-5-5');
    expect(args.fallbacks).toBe('default');
    expect(args.betas).toEqual(['server-side-fallback-2026-07-01']);
    expect((args.output_config as { format?: unknown }).format).toBeTruthy();
    const content = JSON.stringify(args.messages);
    expect(content).toContain('ali');
    expect(content).not.toContain('teacherId');
  });

  test('refusal surfaces as AiRefusalError', async () => {
    __setAiClient(fakeClient({ stop_reason: 'refusal', content: [] }).client);
    await expect(generateWeeklySummary(context, 'parent')).rejects.toBeInstanceOf(AiRefusalError);
  });
});

describe('weekly summary route', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type TestHandler = (req: NextRequest, user: any) => Promise<Response>;
  const req = (body: unknown) =>
    new NextRequest('http://localhost/api/ai/weekly-summary', { method: 'POST', body: JSON.stringify(body) });

  test('access rules and caching', async () => {
    const route = await import('@/app/api/ai/weekly-summary/route');
    const POST = route.POST as unknown as TestHandler;
    const { client, calls } = fakeClient({ stop_reason: 'end_turn', content: [{ type: 'text', text: '**Özet** iyi' }] });
    __setAiClient(client);

    // Teacher of another student, parent of another child
    expect((await POST(req({ studentId: 's2' }), { userId: 't1', role: 'TEACHER' })).status).toBe(404);
    expect((await POST(req({ studentId: 's1' }), { userId: 'p2', role: 'PARENT' })).status).toBe(404);
    expect((await POST(req({}), { userId: 't1', role: 'TEACHER' })).status).toBe(404);

    const ok = await POST(req({ studentId: 's1' }), { userId: 'p1', role: 'PARENT' });
    expect(ok.status).toBe(200);
    const data = await ok.json();
    expect(data.data.summary).toBe('**Özet** iyi');
    expect(data.data.cached).toBe(false);
    expect(String(calls[0].system)).toContain('velisi');

    const again = await (await POST(req({ studentId: 's1' }), { userId: 'p1', role: 'PARENT' })).json();
    expect(again.data.cached).toBe(true);
    expect(calls).toHaveLength(1);

    // Student always gets their own summary, in the student tone
    await POST(req({ studentId: 'someone-else' }), { userId: 's9', role: 'STUDENT' });
    expect(String(calls[1].system)).toContain('öğrencinin kendisi');
  });

  test('503 when AI is not configured', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const route = await import('@/app/api/ai/weekly-summary/route');
    const POST = route.POST as unknown as TestHandler;
    const res = await POST(req({ studentId: 's1' }), { userId: 't1', role: 'TEACHER' });
    expect(res.status).toBe(503);
  });
});
