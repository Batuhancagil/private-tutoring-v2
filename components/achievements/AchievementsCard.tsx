'use client';

import { useEffect, useState } from 'react';
import { Award, Flame, Lock, Target } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface BadgeData {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  earnedOn?: string;
  progress?: { current: number; target: number; unit?: string };
}

export interface AchievementsData {
  currentStreak: number;
  longestStreak: number;
  loggedToday: boolean;
  activeDays: number;
  totalQuestions: number;
  weekQuestions: number;
  weekAccuracy: number | null;
  badges: BadgeData[];
}

function formatDay(iso?: string) {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AchievementsView({ data, compact = false }: { data: AchievementsData; compact?: boolean }) {
  const stats = [
    {
      label: 'Güncel seri',
      value: `${data.currentStreak} gün`,
      hint: data.loggedToday ? 'Bugünkü giriş tamam' : data.currentStreak > 0 ? 'Bugün giriş yaparsan devam eder' : 'Bugün başla',
      icon: Flame,
    },
    { label: 'En uzun seri', value: `${data.longestStreak} gün`, hint: `${data.activeDays} aktif gün`, icon: Award },
    {
      label: 'Son 7 gün',
      value: `${data.weekQuestions.toLocaleString('tr-TR')} soru`,
      hint: data.weekAccuracy !== null ? `%${data.weekAccuracy.toLocaleString('tr-TR')} doğruluk` : 'Henüz veri yok',
      icon: Target,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="rounded-lg border bg-muted/40 p-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
              {label}
            </div>
            <p className="mt-1 text-xl font-semibold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
      </div>

      <ul className={cn('grid gap-2', compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4')}>
        {data.badges.map((b) => (
          <li
            key={b.id}
            className={cn(
              'rounded-lg border p-3',
              b.earned ? 'border-primary/30 bg-primary/5' : 'bg-card opacity-80'
            )}
            title={b.description}
          >
            <div className="flex items-center gap-2">
              {b.earned ? (
                <Award className="h-4 w-4 text-primary" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-foreground">{b.title}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{b.description}</p>
            {b.earned && b.earnedOn && (
              <p className="mt-1 text-xs text-primary">{formatDay(b.earnedOn)}</p>
            )}
            {!b.earned && b.progress && (
              <div className="mt-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, (b.progress.current / b.progress.target) * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {b.progress.unit === '%'
                    ? `Doğruluk %${b.progress.current} / %${b.progress.target}`
                    : `${b.progress.current.toLocaleString('tr-TR')} / ${b.progress.target.toLocaleString('tr-TR')}`}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Fetches achievements from `url` (student or teacher endpoint) and renders them in a card. */
export function AchievementsCard({ url, title = 'Seri ve Rozetler' }: { url: string; title?: string }) {
  const [data, setData] = useState<AchievementsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Başarılar yüklenemedi');
        if (!cancelled) setData(json.data);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Her gün soru çözerek serini koru, rozetleri topla.</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : !data ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : (
          <AchievementsView data={data} />
        )}
      </CardContent>
    </Card>
  );
}
