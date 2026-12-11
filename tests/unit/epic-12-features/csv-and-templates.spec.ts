/**
 * @jest-environment node
 */
import { parseCsv, parseCsvObjects } from '@/lib/csv';
import { buildAssignmentRows, assignmentsToItems } from '@/lib/template-service';
import { generatePassword, validatePassword } from '@/lib/auth';
import { toISODate, parseDateOnly } from '@/lib/date-utils';

jest.mock('@/lib/prisma', () => ({ prisma: {} }));

describe('csv', () => {
  test('comma CSV with quotes', () => {
    expect(parseCsv('a,b\n"x, y","he said ""hi"""\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'he said "hi"'],
    ]);
  });

  test('semicolon CSV with BOM, CRLF and blank lines', () => {
    const rows = parseCsvObjects('﻿kullanici_adi;sifre\r\nali;Abc12345\r\n\r\nayse;\r\n');
    expect(rows).toEqual([
      { kullanici_adi: 'ali', sifre: 'Abc12345' },
      { kullanici_adi: 'ayse', sifre: '' },
    ]);
  });
});

describe('generatePassword', () => {
  test('always passes the password policy', () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword();
      expect(p).toHaveLength(10);
      expect(validatePassword(p).valid).toBe(true);
    }
  });
});

describe('templates', () => {
  test('buildAssignmentRows offsets start and computes end', () => {
    const rows = buildAssignmentRows('s1', '2026-12-14', [
      { topicId: 't1', resourceId: null, questionCount: 300, dailyTarget: 100, examMode: false, offsetDays: 0 },
      { topicId: 't2', resourceId: null, questionCount: 50, dailyTarget: 100, examMode: true, offsetDays: 3 },
    ]);
    expect(toISODate(rows[0].startDate)).toBe('2026-12-14');
    expect(toISODate(rows[0].endDate)).toBe('2026-12-16');
    expect(toISODate(rows[1].startDate)).toBe('2026-12-17');
    expect(toISODate(rows[1].endDate)).toBe('2026-12-17');
    expect(rows[1].examMode).toBe(true);
  });

  test('assignmentsToItems keeps relative spacing and filters past', () => {
    const a = (start: string, end: string, topicId: string) => ({
      topicId,
      resourceId: null,
      startDate: parseDateOnly(start),
      endDate: parseDateOnly(end),
      questionCount: 100,
      dailyTarget: 50,
      examMode: false,
    });
    const items = assignmentsToItems(
      [a('2026-12-10', '2026-12-11', 'late'), a('2026-12-01', '2026-12-02', 'past'), a('2026-12-05', '2026-12-06', 'mid')],
      parseDateOnly('2026-12-03')
    );
    expect(items.map((i) => [i.topicId, i.offsetDays])).toEqual([
      ['mid', 0],
      ['late', 5],
    ]);
  });
});
