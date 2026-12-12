'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ParentAssignment } from './ParentAssignment';
import { ParentList } from './ParentList';
import { DualMetricsDisplay } from './DualMetricsDisplay';
import { ProgressIndicator } from './ProgressIndicator';
import { AlertList } from './AlertList';
import { ProgressTable } from './ProgressTable';
import { ResetPasswordButton } from './ResetPasswordButton';
import { ExamsPanel } from '@/components/exams/ExamsPanel';
import { AchievementsCard } from '@/components/achievements/AchievementsCard';
import { AiSuggestionsButton } from '@/components/ai/AiSuggestionsButton';
import { WeeklySummaryCard } from '@/components/ai/WeeklySummaryCard';

interface Student {
  id: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}

interface StudentDetailClientProps {
  student: Student;
}

export function StudentDetailClient({ student }: StudentDetailClientProps) {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);
  const [detailData, setDetailData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDetailData() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/teacher/students/${student.id}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Öğrenci ayrıntıları alınamadı');
        }

        setDetailData(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Öğrenci ayrıntıları yüklenemedi');
      } finally {
        setLoading(false);
      }
    }

    fetchDetailData();
  }, [student.id]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleParentAssigned = () => {
    // Refresh parent list
    setRefreshKey((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
        <p className="mt-4 text-muted-foreground">Öğrenci ayrıntıları yükleniyor...</p>
      </div>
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

  return (
    <div className="space-y-6">
      {/* Student Information */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle>Öğrenci Bilgileri</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <AiSuggestionsButton studentId={student.id} username={student.username} />
            <ResetPasswordButton userId={student.id} username={student.username} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground/80">
                Kullanıcı adı
              </label>
              <p className="mt-1 text-foreground">{student.username}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground/80">
                Oluşturulma Tarihi
              </label>
              <p className="mt-1 text-foreground">
                {formatDate(student.createdAt)}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground/80">
                Son Güncelleme
              </label>
              <p className="mt-1 text-foreground">
                {formatDate(student.updatedAt)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress Metrics */}
      {detailData && (
        <>
          <DualMetricsDisplay studentId={student.id} />

          {/* Question Counts Breakdown */}
          {detailData.questionCounts && (
            <Card>
              <CardHeader>
                <CardTitle>Soru Dağılımı</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Doğru</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {detailData.questionCounts.right.toLocaleString('tr-TR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Yanlış</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                      {detailData.questionCounts.wrong.toLocaleString('tr-TR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Boş</p>
                    <p className="text-2xl font-bold text-muted-foreground">
                      {detailData.questionCounts.empty.toLocaleString('tr-TR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Bonus</p>
                    <p className="text-2xl font-bold text-primary">
                      {detailData.questionCounts.bonus.toLocaleString('tr-TR')}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t">
                  <p className="text-sm text-muted-foreground">Toplam Soru</p>
                  <p className="text-2xl font-bold text-foreground">
                    {detailData.questionCounts.total.toLocaleString('tr-TR')}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Low Accuracy Alerts */}
          {detailData.alerts && detailData.alerts.length > 0 && (
            <AlertList studentId={student.id} />
          )}

          {/* Topics Progress */}
          {detailData.topics && detailData.topics.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Konuya Göre İlerleme</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {detailData.topics.map((topic: any) => (
                    <div
                      key={topic.id}
                      className="p-4 border rounded-xl hover:bg-muted/50"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-foreground">
                              {topic.name}
                            </h4>
                            {topic.progress && (
                              <ProgressIndicator
                                accuracy={topic.progress.accuracy}
                                threshold={70}
                                showLabel={false}
                                size="sm"
                              />
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Ders: {topic.lesson.name}
                          </p>
                          {topic.progress && (
                            <div className="mt-2 text-sm text-muted-foreground">
                              <p>
                                Doğruluk: {topic.progress.accuracy !== null ? `${topic.progress.accuracy.toFixed(1)}%` : 'N/A'}
                              </p>
                              <p>
                                Sorular: {topic.progress.totalQuestions.toLocaleString('tr-TR')}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Progress Table */}
          <ProgressTable studentId={student.id} threshold={70} />
        </>
      )}

      {/* AI weekly summary (only when AI is configured) */}
      <WeeklySummaryCard studentId={student.id} description="Öğrencinin son haftasının yapay zekâ ile hazırlanmış özeti" />

      {/* Streaks & badges */}
      <AchievementsCard url={`/api/teacher/students/${student.id}/achievements`} />

      {/* Mock exams */}
      <ExamsPanel
        apiBase={`/api/teacher/students/${student.id}/exams`}
        description="Öğrencinin deneme sonuçları. Öğrenci de kendi hesabından ekleyebilir."
      />

      {/* Parent Assignment */}
      <ParentAssignment
        studentId={student.id}
        onAssigned={handleParentAssigned}
      />

      {/* Assigned Parents List */}
      <ParentList
        key={refreshKey}
        studentId={student.id}
        onParentRemoved={handleParentAssigned}
      />

      {/* Back Button */}
      <div className="flex justify-end">
        <Button variant="outline" onClick={() => router.push('/teacher/students')}>
          Öğrencilere Dön
        </Button>
      </div>
    </div>
  );
}

