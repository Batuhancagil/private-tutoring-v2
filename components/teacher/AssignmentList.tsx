'use client';

import { useState, useEffect, useImperativeHandle, forwardRef, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Assignment {
  id: string;
  studentId: string;
  topicId: string;
  resourceId?: string | null;
  startDate: string;
  endDate: string;
  questionCount: number;
  dailyTarget: number;
  examMode: boolean;
  isPast?: boolean; // Computed field from API
  student: {
    id: string;
    username: string;
    role: string;
  };
  topic: {
    id: string;
    name: string;
    lesson: {
      id: string;
      name: string;
      teacherId: string | null;
    };
  };
}

interface AssignmentListProps {
  onEdit: (assignment: Assignment) => void;
  onDelete: (assignment: Assignment) => void;
  startDate?: string; // Optional date range filter start date
  endDate?: string; // Optional date range filter end date
  defaultFilterType?: FilterType; // Optional default filter type
}

export interface AssignmentListRef {
  refresh: () => Promise<void>;
}

type FilterType = 'all' | 'current-future' | 'past' | 'custom-range';

export const AssignmentList = forwardRef<AssignmentListRef, AssignmentListProps>(
  ({ onEdit, onDelete, startDate: propStartDate, endDate: propEndDate, defaultFilterType }, ref) => {
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterType, setFilterType] = useState<FilterType>(defaultFilterType || 'all');
    const [customStartDate, setCustomStartDate] = useState(propStartDate || '');
    const [customEndDate, setCustomEndDate] = useState(propEndDate || '');

    const fetchAssignments = async () => {
      try {
        setLoading(true);
        setError(null);

        // Build query parameters based on filter type
        const params = new URLSearchParams();
        
        if (filterType === 'past') {
          // Filter for past assignments (endDate < today or propEndDate)
          // If propEndDate is provided, use it; otherwise use today
          const endDateThreshold = propEndDate ? new Date(propEndDate) : new Date();
          endDateThreshold.setHours(0, 0, 0, 0);
          params.append('endDateBefore', endDateThreshold.toISOString());
          
          // If propStartDate is provided, add start date filter
          if (propStartDate) {
            const startDate = new Date(propStartDate);
            startDate.setHours(0, 0, 0, 0);
            params.append('startDate', startDate.toISOString());
          }
        } else if (filterType === 'current-future') {
          // Filter for current/future assignments (endDate >= today)
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          params.append('endDate', today.toISOString());
        } else if (filterType === 'custom-range') {
          // Custom date range filtering
          if (customStartDate) {
            params.append('startDate', new Date(customStartDate).toISOString());
          }
          if (customEndDate) {
            params.append('endDate', new Date(customEndDate).toISOString());
          }
        }

        const response = await fetch(`/api/teacher/assignments?${params.toString()}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Ödevler alınamadı');
        }

        setAssignments(data.data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Ödevler yüklenemedi'
        );
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      fetchAssignments();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterType, customStartDate, customEndDate, propStartDate, propEndDate]);

    // Filter assignments client-side for additional filtering (e.g., past vs current)
    const filteredAssignments = useMemo(() => {
      if (filterType === 'all') {
        return assignments;
      } else if (filterType === 'current-future') {
        // Additional client-side filtering to ensure we only show current/future
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return assignments.filter((assignment) => {
          const endDate = new Date(assignment.endDate);
          endDate.setHours(0, 0, 0, 0);
          return endDate >= today;
        });
      } else if (filterType === 'past') {
        // Additional client-side filtering to ensure we only show past
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return assignments.filter((assignment) => {
          const endDate = new Date(assignment.endDate);
          endDate.setHours(0, 0, 0, 0);
          return endDate < today;
        });
      }
      return assignments;
    }, [assignments, filterType]);

    // Expose refresh function to parent component
    useImperativeHandle(ref, () => ({
      refresh: fetchAssignments,
    }));

    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    };

    const formatDateTime = (dateString: string) => {
      return new Date(dateString).toLocaleString('tr-TR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    };

    if (loading) {
      return (
        <Card>
          <CardContent>
            <div className="py-8 text-center text-muted-foreground">
              Ödevler yükleniyor...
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
              <Button onClick={fetchAssignments} variant="outline">
                Tekrar Dene
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }

    if (filteredAssignments.length === 0 && !loading) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Ödevler</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-muted-foreground">
              {filterType === 'all' 
                ? 'Ödev bulunamadı. Başlamak için ilk ödevi oluşturun.'
                : `${filterType === 'past' ? 'Geçmiş' : filterType === 'current-future' ? 'Güncel veya gelecek' : 'Eşleşen'} ödev bulunamadı.`
              }
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Ödevler</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filter Controls */}
          <div className="mb-4 space-y-4 p-4 bg-muted/50 rounded-xl">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex-1">
                <Label htmlFor="filterType" className="mb-2 block">Ödevleri Filtrele</Label>
                <NativeSelect
                  id="filterType"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as FilterType)}
                >
                  <option value="all">Tüm Ödevler</option>
                  <option value="current-future">Güncel/Gelecek</option>
                  <option value="past">Geçmiş Ödevler</option>
                  <option value="custom-range">Özel Tarih Aralığı</option>
                </NativeSelect>
              </div>

              {filterType === 'custom-range' && (
                <div className="flex flex-col sm:flex-row gap-4 flex-1">
                  <div className="flex-1">
                    <Label htmlFor="customStartDate" className="mb-2 block">Başlangıç Tarihi</Label>
                    <Input
                      id="customStartDate"
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                    />
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="customEndDate" className="mb-2 block">Bitiş Tarihi</Label>
                    <Input
                      id="customEndDate"
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    Öğrenci
                  </TableHead>
                  <TableHead>
                    Konu
                  </TableHead>
                  <TableHead>
                    Başlangıç Tarihi
                  </TableHead>
                  <TableHead>
                    Bitiş Tarihi
                  </TableHead>
                  <TableHead>
                    Sorular
                  </TableHead>
                  <TableHead>
                    Günlük Hedef
                  </TableHead>
                  <TableHead>
                    İşlemler
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssignments.map((assignment) => {
                  const isPast = assignment.isPast ?? (() => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const endDate = new Date(assignment.endDate);
                    endDate.setHours(0, 0, 0, 0);
                    return endDate < today;
                  })();
                  
                  return (
                  <TableRow
                    key={assignment.id}
                    className={`border-b border-border hover:bg-muted/50 ${
                      isPast ? 'opacity-60 bg-muted/50' : ''
                    }`}
                  >
                    <TableCell>
                      {assignment.student.username}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {assignment.topic.name}
                        {assignment.topic.lesson.teacherId === null && (
                          <span className="text-xs text-muted-foreground">
                            (Genel)
                          </span>
                        )}
                        {isPast && (
                          <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded">
                            Geçmiş
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {formatDateTime(assignment.startDate)}
                    </TableCell>
                    <TableCell>
                      {formatDateTime(assignment.endDate)}
                    </TableCell>
                    <TableCell>
                      {assignment.questionCount}
                    </TableCell>
                    <TableCell>
                      {assignment.dailyTarget}/day
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(assignment)}
                        >
                          Düzenle
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => onDelete(assignment)}
                        >
                          Sil
                        </Button>
                      </div>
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
);

AssignmentList.displayName = 'AssignmentList';

