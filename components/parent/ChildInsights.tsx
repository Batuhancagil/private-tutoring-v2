'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AchievementsView, AchievementsData } from '@/components/achievements/AchievementsCard';
import { ExamsPanel, Exam } from '@/components/exams/ExamsPanel';
import { WeeklySummaryCard } from '@/components/ai/WeeklySummaryCard';

interface ChildAchievements {
  child: { id: string; username: string };
  achievements: AchievementsData;
}

const extractExams = (data: unknown) => {
  const rows = (data as { exams: Exam[] }[]) ?? [];
  return rows[0]?.exams ?? [];
};

/** Streaks/badges and mock exams for the selected child (read-only). */
export function ChildInsights({ studentId }: { studentId: string }) {
  const [achievements, setAchievements] = useState<ChildAchievements[] | null>(null);

  useEffect(() => {
    fetch('/api/parent/achievements')
      .then((r) => r.json())
      .then((d) => setAchievements(d.data ?? []))
      .catch(() => setAchievements([]));
  }, []);

  const current = achievements?.find((a) => a.child.id === studentId);

  return (
    <>
      <WeeklySummaryCard key={`summary-${studentId}`} studentId={studentId} description="Çocuğunuzun son haftasının yapay zekâ ile hazırlanmış özeti" />
      <Card>
        <CardHeader>
          <CardTitle>Çalışma Düzeni</CardTitle>
          <CardDescription>Günlük giriş serisi ve kazanılan rozetler</CardDescription>
        </CardHeader>
        <CardContent>
          {achievements === null ? (
            <Skeleton className="h-24" />
          ) : current ? (
            <AchievementsView data={current.achievements} compact />
          ) : (
            <p className="text-sm text-muted-foreground">Veri yok.</p>
          )}
        </CardContent>
      </Card>
      <ExamsPanel
        key={studentId}
        apiBase={`/api/parent/exams?studentId=${encodeURIComponent(studentId)}`}
        canEdit={false}
        description="Çocuğunuzun deneme sonuçları ve net gelişimi"
        extract={extractExams}
      />
    </>
  );
}
