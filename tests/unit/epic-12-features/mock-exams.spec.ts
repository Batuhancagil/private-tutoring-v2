import { calculateNet, summarizeExam, validateResults } from '@/lib/mock-exams';

describe('mock exams', () => {
  test('YKS net uses 4 wrong = 1 right', () => {
    expect(calculateNet('TYT', 30, 8)).toBe(28);
    expect(calculateNet('AYT', 10, 3)).toBe(9.25);
  });

  test('LGS net uses 3 wrong = 1 right', () => {
    expect(calculateNet('LGS', 15, 3)).toBe(14);
    expect(calculateNet('LGS', 10, 1)).toBe(9.67);
  });

  test('OTHER exams have no penalty', () => {
    expect(calculateNet('OTHER', 10, 5)).toBe(10);
  });

  test('summarizeExam totals subjects', () => {
    const s = summarizeExam('TYT', [
      { subject: 'Türkçe', rightCount: 30, wrongCount: 4, emptyCount: 6 },
      { subject: 'Temel Matematik', rightCount: 20, wrongCount: 8, emptyCount: 12 },
    ]);
    expect(s.totalRight).toBe(50);
    expect(s.totalNet).toBe(29 + 18);
    expect(s.subjects[0].net).toBe(29);
  });

  test('validateResults catches overflow and duplicates', () => {
    expect(validateResults('TYT', [{ subject: 'Türkçe', rightCount: 30, wrongCount: 5, emptyCount: 5 }])).toEqual([]);
    expect(validateResults('TYT', [{ subject: 'Türkçe', rightCount: 30, wrongCount: 10, emptyCount: 5 }])).toHaveLength(1);
    expect(
      validateResults('LGS', [
        { subject: 'Matematik', rightCount: 1, wrongCount: 0, emptyCount: 0 },
        { subject: 'Matematik', rightCount: 1, wrongCount: 0, emptyCount: 0 },
      ])
    ).toHaveLength(1);
    // Unknown subjects are allowed (custom exams) without a max
    expect(validateResults('OTHER', [{ subject: 'Kendi Dersim', rightCount: 500, wrongCount: 0, emptyCount: 0 }])).toEqual([]);
  });
});
