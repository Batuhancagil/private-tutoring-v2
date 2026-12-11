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
          throw new Error(data.error || 'Failed to fetch students');
        }

        setStudents(data.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load students');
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
    return new Date(dateString).toLocaleDateString('en-US', {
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
            Loading students...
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
            <Button onClick={() => window.location.reload()}>Retry</Button>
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
            <p className="mb-2">No students found.</p>
            <p className="text-sm">Create your first student account to get started.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Students</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters and Sorting */}
        <div className="mb-4 flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Filter:
            </label>
            <NativeSelect
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              containerClassName="w-auto"
              className="h-9"
            >
              <option value="all">All</option>
              <option value="green">On Track</option>
              <option value="yellow">Needs Attention</option>
              <option value="red">Struggling</option>
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Sort by:
            </label>
            <NativeSelect
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              containerClassName="w-auto"
              className="h-9"
            >
              <option value="name">Name</option>
              <option value="status">Status</option>
              <option value="accuracy">Accuracy</option>
            </NativeSelect>
          </div>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  Status
                </TableHead>
                <TableHead>
                  Username
                </TableHead>
                <TableHead>
                  Accuracy
                </TableHead>
                <TableHead>
                  Created
                </TableHead>
                <TableHead className="text-right">
                  Actions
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
                        View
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

