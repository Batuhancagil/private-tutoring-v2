'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ProgressIndicator } from './ProgressIndicator';
import { getProgressColorClasses } from '@/lib/progress-helpers';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface TopicProgress {
  topicId: string;
  topicName: string;
  accuracy: number | null;
  totalQuestions: number;
  rightCount: number;
  wrongCount: number;
  emptyCount: number;
  bonusCount: number;
  status: string;
  color: 'green' | 'yellow' | 'red';
  lastUpdated: Date | null;
}

interface LessonData {
  lessonId: string;
  lessonName: string;
  topics: TopicProgress[];
}

interface ProgressTableProps {
  studentId: string;
  threshold?: number;
}

/**
 * ProgressTable Component
 * Displays hierarchical table of student progress by lessons and topics
 */
export function ProgressTable({ studentId, threshold: thresholdProp }: ProgressTableProps) {
  const [data, setData] = useState<LessonData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lessonFilter, setLessonFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'green' | 'yellow' | 'red'>('all');
  const [sortBy, setSortBy] = useState<'lesson' | 'topic' | 'accuracy'>('lesson');
  const [threshold, setThreshold] = useState<number>(thresholdProp ?? 70);

  useEffect(() => {
    async function fetchThreshold() {
      try {
        const response = await fetch('/api/teacher/preferences/threshold');
        const result = await response.json();
        if (response.ok && result.data?.threshold) {
          setThreshold(result.data.threshold);
        }
      } catch (err) {
        // Use default if fetch fails
      }
    }

    fetchThreshold();
  }, []);

  useEffect(() => {
    async function fetchProgressTable() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/teacher/students/${studentId}/progress-table`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'İlerleme tablosu alınamadı');
        }

        setData(result.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'İlerleme tablosu yüklenemedi');
      } finally {
        setLoading(false);
      }
    }

    fetchProgressTable();
  }, [studentId]);

  // Filter and sort data
  const filteredAndSortedData = useMemo(() => {
    let filtered = data;

    // Apply lesson filter
    if (lessonFilter !== 'all') {
      filtered = filtered.filter((lesson) => lesson.lessonId === lessonFilter);
    }

    // Apply status filter to topics
    if (statusFilter !== 'all') {
      filtered = filtered.map((lesson) => ({
        ...lesson,
        topics: lesson.topics.filter((topic) => topic.color === statusFilter),
      }));
    }

    // Apply sorting
    const sorted = [...filtered].map((lesson) => {
      const sortedTopics = [...lesson.topics].sort((a, b) => {
        switch (sortBy) {
          case 'topic':
            return a.topicName.localeCompare(b.topicName);
          case 'accuracy':
            const aAcc = a.accuracy ?? -1;
            const bAcc = b.accuracy ?? -1;
            return bAcc - aAcc; // Descending
          case 'lesson':
          default:
            return 0; // Keep original order
        }
      });
      return { ...lesson, topics: sortedTopics };
    });

    return sorted;
  }, [data, lessonFilter, statusFilter, sortBy]);

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">İlerleme tablosu yükleniyor...</div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-8 text-red-500">Hata: {error}</div>
        </CardContent>
      </Card>
    );
  }

  // Flatten data for table display
  const tableRows = filteredAndSortedData.flatMap((lesson) =>
    lesson.topics.map((topic) => ({
      lessonName: lesson.lessonName,
      lessonId: lesson.lessonId,
      ...topic,
    }))
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>İlerleme Tablosu</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="mb-4 flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Ders:
            </label>
            <NativeSelect
              value={lessonFilter}
              onChange={(e) => setLessonFilter(e.target.value)}
              containerClassName="w-auto"
              className="h-9"
            >
              <option value="all">Tüm Dersler</option>
              {data.map((lesson) => (
                <option key={lesson.lessonId} value={lesson.lessonId}>
                  {lesson.lessonName}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Durum:
            </label>
            <NativeSelect
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              containerClassName="w-auto"
              className="h-9"
            >
              <option value="all">Tümü</option>
              <option value="green">Yolunda</option>
              <option value="yellow">İlgi Gerekiyor</option>
              <option value="red">Zorlanıyor</option>
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Sırala:
            </label>
            <NativeSelect
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              containerClassName="w-auto"
              className="h-9"
            >
              <option value="lesson">Ders</option>
              <option value="topic">Konu</option>
              <option value="accuracy">Doğruluk</option>
            </NativeSelect>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  Ders
                </TableHead>
                <TableHead>
                  Konu
                </TableHead>
                <TableHead>
                  Durum
                </TableHead>
                <TableHead>
                  Doğruluk
                </TableHead>
                <TableHead>
                  Sorular
                </TableHead>
                <TableHead>
                  Dağılım
                </TableHead>
                <TableHead>
                  Son Güncelleme
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    İlerleme verisi bulunamadı
                  </TableCell>
                </TableRow>
              ) : (
                tableRows.map((row) => {
                  const colorClasses = getProgressColorClasses(row.color);
                  return (
                    <TableRow
                      key={`${row.lessonId}-${row.topicId}`}
                      className={`border-b border-border hover:bg-muted/50 ${
                        row.color === 'red'
                          ? 'bg-red-50/50 dark:bg-red-900/10'
                          : row.color === 'yellow'
                          ? 'bg-yellow-50/50 dark:bg-yellow-900/10'
                          : ''
                      }`}
                    >
                      <TableCell>
                        {row.lessonName}
                      </TableCell>
                      <TableCell>
                        {row.topicName}
                      </TableCell>
                      <TableCell>
                        <ProgressIndicator
                          accuracy={row.accuracy}
                          threshold={threshold}
                          showLabel={false}
                          size="sm"
                        />
                      </TableCell>
                      <TableCell>
                        {row.accuracy !== null ? `${row.accuracy.toFixed(1)}%` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {row.totalQuestions.toLocaleString('tr-TR')}
                      </TableCell>
                      <TableCell>
                        R:{row.rightCount} W:{row.wrongCount} E:{row.emptyCount}
                        {row.bonusCount > 0 && ` B:${row.bonusCount}`}
                      </TableCell>
                      <TableCell>
                        {row.lastUpdated
                          ? new Date(row.lastUpdated).toLocaleDateString('tr-TR')
                          : 'Hiç'}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

