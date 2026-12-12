'use client';

import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ProgressBar } from './ProgressBar';
import { ProgressIndicator } from './ProgressIndicator';
import { ErrorBoundary } from '@/components/ErrorBoundary';

interface DualMetrics {
  programProgress: number;
  conceptMastery: number | null;
  totalSolved: number;
  totalAssigned: number;
  totalRight: number;
  totalAttempted: number;
  lastUpdated: Date;
}

interface DualMetricsDisplayProps {
  studentId: string;
}

/**
 * DualMetricsDisplay Component
 * Displays Program Progress and Concept Mastery metrics side-by-side
 */
export function DualMetricsDisplay({ studentId }: DualMetricsDisplayProps) {
  const [metrics, setMetrics] = useState<DualMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchMetrics() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `/api/teacher/progress/student/${studentId}/metrics`
        );

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Metrikler alınamadı');
        }

        const result = await response.json();
        setMetrics(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Metrikler yüklenemedi');
      } finally {
        setLoading(false);
      }
    }

    if (studentId) {
      fetchMetrics();
    }
  }, [studentId]);

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Metrikler yükleniyor...</div>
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

  if (!metrics) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Metrik yok</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ErrorBoundary
      fallback={
        <Card>
          <CardContent>
            <div className="text-center py-8 text-red-500">
              İlerleme metrikleri yüklenemedi. Lütfen sayfayı yenileyin.
            </div>
          </CardContent>
        </Card>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Öğrenci İlerleme Metrikleri</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Program Progress */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-sm font-medium text-foreground/80 flex items-center gap-2">
                  Program İlerlemesi
                  <ProgressIndicator
                    accuracy={metrics.programProgress}
                    threshold={70}
                    showLabel={false}
                    size="sm"
                  />
                </h4>
              </div>
              <ProgressBar
                value={metrics.programProgress}
                label=""
                showPercentage={true}
                color="auto"
                threshold={70}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {metrics.totalSolved.toLocaleString('tr-TR')} / {metrics.totalAssigned.toLocaleString('tr-TR')} soru çözüldü
              </p>
            </div>

            {/* Concept Mastery */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-sm font-medium text-foreground/80 flex items-center gap-2">
                  Konu Hakimiyeti
                  {metrics.conceptMastery !== null && (
                    <ProgressIndicator
                      accuracy={metrics.conceptMastery}
                      threshold={70}
                      showLabel={false}
                      size="sm"
                    />
                  )}
                </h4>
              </div>
              <ProgressBar
                value={metrics.conceptMastery ?? 0}
                label=""
                showPercentage={true}
                color={metrics.conceptMastery !== null ? 'auto' : 'red'}
                threshold={70}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {metrics.totalRight.toLocaleString('tr-TR')} / {metrics.totalAttempted.toLocaleString('tr-TR')} doğru
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </ErrorBoundary>
  );
}

