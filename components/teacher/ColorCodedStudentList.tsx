'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ProgressIndicator } from './ProgressIndicator';
import { getProgressColorClasses } from '@/lib/progress-helpers';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface StudentWithProgress {
  id: string;
  username: string;
  createdAt: string;
  accuracy: number | null;
  status: string;
  color: 'green' | 'yellow' | 'red';
  programProgress: number | null;
  conceptMastery: number | null;
}

interface ColorCodedStudentListProps {
  threshold?: number;
}

/**
 * ColorCodedStudentList Component
 * Displays students with color-coded status indicators
 */
export function ColorCodedStudentList({ threshold: thresholdProp }: ColorCodedStudentListProps) {
  const router = useRouter();
  const [students, setStudents] = useState<StudentWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'green' | 'yellow' | 'red'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'status' | 'accuracy'>('name');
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
    async function fetchStudents() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/teacher/students/progress`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Öğrenciler alınamadı');
        }

        setStudents(data.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Öğrenciler yüklenemedi');
      } finally {
        setLoading(false);
      }
    }

    fetchStudents();
  }, []);

  // Filter and sort students
  const filteredAndSortedStudents = useMemo(() => {
    let filtered = students;

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((student) => student.color === statusFilter);
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'status':
          // Sort by color: green → yellow → red
          const colorOrder = { green: 0, yellow: 1, red: 2 };
          return colorOrder[a.color] - colorOrder[b.color];
        case 'accuracy':
          const aAcc = a.accuracy ?? -1;
          const bAcc = b.accuracy ?? -1;
          return bAcc - aAcc; // Descending
        case 'name':
        default:
          return a.username.localeCompare(b.username);
      }
    });

    return sorted;
  }, [students, statusFilter, sortBy]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            Öğrenciler yükleniyor...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Tekrar Dene</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (students.length === 0) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            <p className="mb-2">Öğrenci bulunamadı.</p>
            <p className="text-sm">Başlamak için ilk öğrenci hesabını oluşturun.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Öğrenciler</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters and Sorting */}
        <div className="mb-4 flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Filtre:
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
              <option value="name">Ad</option>
              <option value="status">Durum</option>
              <option value="accuracy">Doğruluk</option>
            </NativeSelect>
          </div>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  Durum
                </TableHead>
                <TableHead>
                  Kullanıcı adı
                </TableHead>
                <TableHead>
                  Doğruluk
                </TableHead>
                <TableHead>
                  Oluşturulma
                </TableHead>
                <TableHead className="text-right">
                  İşlemler
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedStudents.map((student) => {
                const colorClasses = getProgressColorClasses(student.color);
                return (
                  <TableRow
                    key={student.id}
                    className={`border-b border-border hover:bg-muted/50 ${
                      student.color === 'red'
                        ? 'bg-red-50/50 dark:bg-red-900/10'
                        : student.color === 'yellow'
                        ? 'bg-yellow-50/50 dark:bg-yellow-900/10'
                        : ''
                    }`}
                  >
                    <TableCell>
                      <ProgressIndicator
                        accuracy={student.accuracy}
                        threshold={threshold}
                        showLabel={true}
                        size="sm"
                      />
                    </TableCell>
                    <TableCell>
                      {student.username}
                    </TableCell>
                    <TableCell>
                      {student.accuracy !== null
                        ? `${student.accuracy.toFixed(1)}%`
                        : 'N/A'}
                    </TableCell>
                    <TableCell>
                      {formatDate(student.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/teacher/students/${student.id}`)}
                      >
                        Görüntüle
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

