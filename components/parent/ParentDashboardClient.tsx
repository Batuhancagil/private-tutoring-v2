'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ProgressGraphs } from './ProgressGraphs';
import { DateRangeSelector, DateRange } from './DateRangeSelector';
import { LowAccuracyAlerts } from './LowAccuracyAlerts';
import { TeacherNotes } from './TeacherNotes';
import { NativeSelect } from '@/components/ui/native-select';
import { ChildInsights } from './ChildInsights';

interface Child {
  id: string;
  username: string;
}

interface ProgressDataPoint {
  date: string;
  totalQuestions: number;
  rightCount: number;
  wrongCount: number;
  emptyCount: number;
  bonusCount: number;
  accuracy: number | null;
}

interface DashboardData {
  children: Child[];
  progressData: ProgressDataPoint[];
}

export function ParentDashboardClient() {
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>({ range: '30d' });

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/parent/progress');
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Panel verileri alınamadı');
        }

        setDashboardData(result.data);
        // Auto-select first child if available
        if (result.data.children.length > 0 && !selectedChildId) {
          setSelectedChildId(result.data.children[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Panel yüklenemedi');
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount to fetch initial dashboard data

  useEffect(() => {
    async function fetchProgressData() {
      if (!selectedChildId) return;

      try {
        setLoading(true);
        setError(null);

        // Build query params
        const params = new URLSearchParams();
        params.append('studentId', selectedChildId);
        params.append('range', dateRange.range);
        if (dateRange.startDate) {
          params.append('startDate', dateRange.startDate);
        }
        if (dateRange.endDate) {
          params.append('endDate', dateRange.endDate);
        }

        const response = await fetch(`/api/parent/progress?${params.toString()}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'İlerleme verileri alınamadı');
        }

        setDashboardData(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'İlerleme verileri yüklenemedi');
      } finally {
        setLoading(false);
      }
    }

    fetchProgressData();
  }, [selectedChildId, dateRange]);

  if (loading && !dashboardData) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
        <p className="mt-4 text-muted-foreground">Panel yükleniyor...</p>
      </div>
    );
  }

  if (error && !dashboardData) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-8 text-red-500">Hata: {error}</div>
        </CardContent>
      </Card>
    );
  }

  const children = dashboardData?.children || [];
  const progressData = dashboardData?.progressData || [];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Low Accuracy Alerts - Display prominently at top */}
      <LowAccuracyAlerts studentId={selectedChildId || undefined} />

      {/* Child Selector */}
      {children.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Çocuk Seçin</CardTitle>
          </CardHeader>
          <CardContent>
            <NativeSelect
              value={selectedChildId || ''}
              onChange={(e) => setSelectedChildId(e.target.value)}
            >
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.username}
                </option>
              ))}
            </NativeSelect>
          </CardContent>
        </Card>
      )}

      {/* Date Range Selector */}
      <DateRangeSelector onRangeChange={setDateRange} loading={loading} />

      {/* Progress Graphs */}
      <ProgressGraphs data={progressData} loading={loading} dateRange={dateRange} />

      {/* Streaks, badges and mock exams */}
      {selectedChildId && <ChildInsights studentId={selectedChildId} />}

      {/* Teacher Notes */}
      <TeacherNotes studentId={selectedChildId || undefined} />
    </div>
  );
}

