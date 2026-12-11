import { MockExamType } from '@prisma/client';

/**
 * Mock exam (deneme sınavı) rules for Turkish central exams.
 * Net = right - wrong * penalty (YKS: 1/4, LGS: 1/3).
 */

export interface SubjectDefinition {
  subject: string;
  questionCount: number;
}

export const EXAM_SUBJECTS: Record<MockExamType, SubjectDefinition[]> = {
  TYT: [
    { subject: 'Türkçe', questionCount: 40 },
    { subject: 'Sosyal Bilimler', questionCount: 20 },
    { subject: 'Temel Matematik', questionCount: 40 },
    { subject: 'Fen Bilimleri', questionCount: 20 },
  ],
  AYT: [
    { subject: 'Matematik', questionCount: 40 },
    { subject: 'Fizik', questionCount: 14 },
    { subject: 'Kimya', questionCount: 13 },
    { subject: 'Biyoloji', questionCount: 13 },
    { subject: 'Türk Dili ve Edebiyatı', questionCount: 24 },
    { subject: 'Tarih-1', questionCount: 10 },
    { subject: 'Coğrafya-1', questionCount: 6 },
    { subject: 'Tarih-2', questionCount: 11 },
    { subject: 'Coğrafya-2', questionCount: 11 },
    { subject: 'Felsefe Grubu', questionCount: 12 },
    { subject: 'Din Kültürü', questionCount: 6 },
  ],
  LGS: [
    { subject: 'Türkçe', questionCount: 20 },
    { subject: 'Matematik', questionCount: 20 },
    { subject: 'Fen Bilimleri', questionCount: 20 },
    { subject: 'T.C. İnkılap Tarihi', questionCount: 10 },
    { subject: 'Din Kültürü', questionCount: 10 },
    { subject: 'İngilizce', questionCount: 10 },
  ],
  YDT: [{ subject: 'Yabancı Dil', questionCount: 80 }],
  OTHER: [],
};

export function wrongPenalty(examType: MockExamType): number {
  return examType === 'LGS' ? 1 / 3 : examType === 'OTHER' ? 0 : 1 / 4;
}

export function calculateNet(examType: MockExamType, right: number, wrong: number): number {
  const net = right - wrong * wrongPenalty(examType);
  return Math.round(net * 100) / 100;
}

export interface ResultInput {
  subject: string;
  rightCount: number;
  wrongCount: number;
  emptyCount: number;
}

/** Returns validation errors (empty array when valid). */
export function validateResults(examType: MockExamType, results: ResultInput[]): string[] {
  const errors: string[] = [];
  const known = new Map(EXAM_SUBJECTS[examType].map((s) => [s.subject, s.questionCount]));
  const seen = new Set<string>();

  for (const r of results) {
    if (seen.has(r.subject)) errors.push(`Duplicate subject: ${r.subject}`);
    seen.add(r.subject);
    const max = known.get(r.subject);
    const total = r.rightCount + r.wrongCount + r.emptyCount;
    if (max !== undefined && total > max) {
      errors.push(`${r.subject}: ${total} answers exceed ${max} questions`);
    }
  }
  return errors;
}

export interface ExamSummary {
  totalRight: number;
  totalWrong: number;
  totalEmpty: number;
  totalNet: number;
  subjects: (ResultInput & { net: number })[];
}

export function summarizeExam(examType: MockExamType, results: ResultInput[]): ExamSummary {
  const subjects = results.map((r) => ({
    subject: r.subject,
    rightCount: r.rightCount,
    wrongCount: r.wrongCount,
    emptyCount: r.emptyCount,
    net: calculateNet(examType, r.rightCount, r.wrongCount),
  }));
  const sum = (k: 'rightCount' | 'wrongCount' | 'emptyCount') =>
    subjects.reduce((acc, s) => acc + s[k], 0);
  return {
    totalRight: sum('rightCount'),
    totalWrong: sum('wrongCount'),
    totalEmpty: sum('emptyCount'),
    totalNet: Math.round(subjects.reduce((acc, s) => acc + s.net, 0) * 100) / 100,
    subjects,
  };
}
