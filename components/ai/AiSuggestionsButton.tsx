'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { todayISO } from '@/lib/date-utils';
import { useAiEnabled } from './useAiEnabled';

interface Suggestion {
  topicId: string;
  lesson: string;
  topic: string;
  resourceId: string | null;
  resourceName: string | null;
  questionCount: number;
  dailyTarget: number;
  offsetDays: number;
  examMode: boolean;
  reason: string;
}

interface Row extends Suggestion {
  selected: boolean;
}

/**
 * Teacher asks AI for assignment suggestions, reviews and edits them,
 * and only the approved ones are created.
 */
export function AiSuggestionsButton({
  studentId,
  username,
  onApplied,
}: {
  studentId: string;
  username: string;
  onApplied?: (created: number) => void;
}) {
  const enabled = useAiEnabled();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [startDate, setStartDate] = useState(todayISO());
  const [created, setCreated] = useState<number | null>(null);

  if (!enabled) return null;

  async function load() {
    setLoading(true);
    setError(null);
    setCreated(null);
    try {
      const res = await fetch(`/api/teacher/students/${studentId}/ai/suggestions`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Öneriler alınamadı');
      setOverview(data.data.overview);
      setRows((data.data.suggestions as Suggestion[]).map((s) => ({ ...s, selected: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Öneriler alınamadı');
    } finally {
      setLoading(false);
    }
  }

  function openDialog() {
    setOpen(true);
    setStartDate(todayISO());
    setRows([]);
    setOverview('');
    load();
  }

  function update(i: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  const selected = rows.filter((r) => r.selected);

  async function apply() {
    if (!selected.length) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/teacher/students/${studentId}/ai/suggestions/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate,
          items: selected.map((r) => ({
            topicId: r.topicId,
            resourceId: r.resourceId,
            questionCount: r.questionCount,
            dailyTarget: r.dailyTarget,
            offsetDays: r.offsetDays,
            examMode: r.examMode,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ödevler oluşturulamadı');
      setCreated(data.data.created);
      onApplied?.(data.data.created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ödevler oluşturulamadı');
    } finally {
      setSaving(false);
    }
  }

  const num = (v: string, min: number) => Math.max(min, parseInt(v, 10) || min);

  return (
    <>
      <Button variant="outline" size="sm" onClick={openDialog}>
        <Sparkles className="h-4 w-4 text-primary" />
        AI ile Ödev Öner
      </Button>
      <Dialog open={open} onOpenChange={(o) => !o && setOpen(false)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>AI Ödev Önerileri · {username}</DialogTitle>
            <DialogDescription>
              Öneriler öğrencinin son çalışmalarına ve deneme sonuçlarına göre hazırlanır. Yalnızca seçip onayladıklarınız atanır.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {created !== null && (
            <Alert variant="success">
              <AlertDescription>{created} ödev oluşturuldu.</AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Öneriler hazırlanıyor, bu biraz sürebilir…</p>
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : (
            <div className="space-y-4">
              {overview && <p className="text-sm text-muted-foreground">{overview}</p>}
              {rows.length === 0 && !error && (
                <p className="text-sm text-muted-foreground">Uygun öneri bulunamadı.</p>
              )}
              {rows.map((r, i) => (
                <div
                  key={`${r.topicId}-${r.resourceId ?? ''}`}
                  className={`rounded-lg border p-3 ${r.selected ? 'border-primary/40 bg-primary/5' : 'border-border'}`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                      checked={r.selected}
                      onChange={(e) => update(i, { selected: e.target.checked })}
                      disabled={created !== null}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {r.lesson} › {r.topic}
                        </span>
                        {r.resourceName && <Badge variant="secondary">{r.resourceName}</Badge>}
                        {r.examMode && <Badge variant="outline">Deneme modu</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{r.reason}</p>
                    </div>
                  </label>
                  <div className="mt-3 grid grid-cols-3 gap-2 pl-7">
                    <div className="space-y-1">
                      <Label className="text-xs">Soru</Label>
                      <Input type="number" min={1} value={r.questionCount} disabled={created !== null}
                        onChange={(e) => update(i, { questionCount: num(e.target.value, 1) })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Günlük hedef</Label>
                      <Input type="number" min={1} value={r.dailyTarget} disabled={created !== null}
                        onChange={(e) => update(i, { dailyTarget: num(e.target.value, 1) })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Başlangıç (+gün)</Label>
                      <Input type="number" min={0} value={r.offsetDays} disabled={created !== null}
                        onChange={(e) => update(i, { offsetDays: num(e.target.value, 0) })} />
                    </div>
                  </div>
                </div>
              ))}
              {rows.length > 0 && (
                <div className="space-y-1">
                  <Label htmlFor="ai-start">Başlangıç tarihi</Label>
                  <Input id="ai-start" type="date" value={startDate} disabled={created !== null}
                    onChange={(e) => setStartDate(e.target.value)} className="w-48" />
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            {created !== null ? (
              <Button onClick={() => setOpen(false)}>Kapat</Button>
            ) : (
              <>
                <Button variant="outline" onClick={load} disabled={loading || saving}>
                  Yeniden öner
                </Button>
                <Button onClick={apply} disabled={loading || saving || selected.length === 0}>
                  {saving ? 'Atanıyor…' : `Seçilenleri ata (${selected.length})`}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
