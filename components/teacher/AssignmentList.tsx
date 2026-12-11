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
          throw new Error(data.error || 'Failed to fetch assignments');
        }

        setAssignments(data.data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load assignments'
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
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    };

    const formatDateTime = (dateString: string) => {
      return new Date(dateString).toLocaleString('en-US', {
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
              Loading assignments...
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
                Try Again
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
            <CardTitle>Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-muted-foreground">
              {filterType === 'all' 
                ? 'No assignments found. Create your first assignment to get started.'
                : `No ${filterType === 'past' ? 'past' : filterType === 'current-future' ? 'current or future' : 'matching'} assignments found.`
              }
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Assignments</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filter Controls */}
          <div className="mb-4 space-y-4 p-4 bg-muted/50 rounded-xl">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex-1">
                <Label htmlFor="filterType" className="mb-2 block">Filter Assignments</Label>
                <NativeSelect
                  id="filterType"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as FilterType)}
                >
                  <option value="all">All Assignments</option>
                  <option value="current-future">Current/Future</option>
                  <option value="past">Past Assignments</option>
                  <option value="custom-range">Custom Date Range</option>
                </NativeSelect>
              </div>

              {filterType === 'custom-range' && (
                <div className="flex flex-col sm:flex-row gap-4 flex-1">
                  <div className="flex-1">
                    <Label htmlFor="customStartDate" className="mb-2 block">Start Date</Label>
                    <Input
                      id="customStartDate"
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                    />
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="customEndDate" className="mb-2 block">End Date</Label>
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
                    Student
                  </TableHead>
                  <TableHead>
                    Topic
                  </TableHead>
                  <TableHead>
                    Start Date
                  </TableHead>
                  <TableHead>
                    End Date
                  </TableHead>
                  <TableHead>
                    Questions
                  </TableHead>
                  <TableHead>
                    Daily Target
                  </TableHead>
                  <TableHead>
                    Actions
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
                            (Global)
                          </span>
                        )}
                        {isPast && (
                          <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded">
                            Past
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
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => onDelete(assignment)}
                        >
                          Delete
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

