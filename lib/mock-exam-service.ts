import { MockExamType, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { summarizeExam, validateResults } from '@/lib/mock-exams';
import { parseDateOnly, todayDate, toISODate } from '@/lib/date-utils';

export const mockExamInputSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  examType: z.nativeEnum(MockExamType),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().max(2000).optional().nullable(),
  results: z
    .array(
      z.object({
        subject: z.string().trim().min(1).max(60),
        rightCount: z.number().int().min(0).max(200),
        wrongCount: z.number().int().min(0).max(200),
        emptyCount: z.number().int().min(0).max(200).default(0),
      })
    )
    .min(1, 'At least one subject is required')
    .max(20),
});

export type MockExamInput = z.infer<typeof mockExamInputSchema>;

const examInclude = { results: { orderBy: { subject: 'asc' as const } } };
type ExamWithResults = Prisma.MockExamGetPayload<{ include: typeof examInclude }>;

export function serializeExam(exam: ExamWithResults) {
  const summary = summarizeExam(exam.examType, exam.results);
  return {
    id: exam.id,
    studentId: exam.studentId,
    name: exam.name,
    examType: exam.examType,
    date: toISODate(exam.date),
    notes: exam.notes,
    createdById: exam.createdById,
    createdAt: exam.createdAt,
    ...summary,
  };
}

/** Validate input and return a 400-style message, or null when OK. */
export function checkExamInput(input: MockExamInput): string | null {
  let date: Date;
  try {
    date = parseDateOnly(input.date);
  } catch {
    return 'Geçersiz tarih biçimi. Beklenen: YYYY-AA-GG';
  }
  if (date > todayDate()) return 'Deneme tarihi gelecekte olamaz';
  const errors = validateResults(input.examType, input.results);
  return errors.length ? errors.join('; ') : null;
}

export async function listExams(studentId: string) {
  const exams = await prisma.mockExam.findMany({
    where: { studentId },
    include: examInclude,
    orderBy: { date: 'asc' },
  });
  return exams.map(serializeExam);
}

export async function createExam(studentId: string, createdById: string, input: MockExamInput) {
  const exam = await prisma.mockExam.create({
    data: {
      studentId,
      createdById,
      name: input.name,
      examType: input.examType,
      date: parseDateOnly(input.date),
      notes: input.notes ?? null,
      results: {
        create: input.results.map((r) => ({
          subject: r.subject,
          rightCount: r.rightCount,
          wrongCount: r.wrongCount,
          emptyCount: r.emptyCount,
        })),
      },
    },
    include: examInclude,
  });
  return serializeExam(exam);
}

export async function updateExam(examId: string, input: MockExamInput) {
  const exam = await prisma.$transaction(async (tx) => {
    await tx.mockExamResult.deleteMany({ where: { examId } });
    return tx.mockExam.update({
      where: { id: examId },
      data: {
        name: input.name,
        examType: input.examType,
        date: parseDateOnly(input.date),
        notes: input.notes ?? null,
        results: {
          create: input.results.map((r) => ({
            subject: r.subject,
            rightCount: r.rightCount,
            wrongCount: r.wrongCount,
            emptyCount: r.emptyCount,
          })),
        },
      },
      include: examInclude,
    });
  });
  return serializeExam(exam);
}
