import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-helpers';
import { EXAM_SUBJECTS, wrongPenalty } from '@/lib/mock-exams';
import { MockExamType } from '@prisma/client';

/** GET /api/exams/subjects - subject lists and wrong-answer penalty per exam type */
async function GETHandler(_request: NextRequest) {
  const data = (Object.keys(EXAM_SUBJECTS) as MockExamType[]).map((examType) => ({
    examType,
    penalty: wrongPenalty(examType),
    subjects: EXAM_SUBJECTS[examType],
  }));
  return NextResponse.json({ success: true, data });
}

export const GET = withAuth(GETHandler);
