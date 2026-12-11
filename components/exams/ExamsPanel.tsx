'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { todayISO } from '@/lib/date-utils';

type ExamType = 'TYT' | 'AYT' | 'LGS' | 'YDT' | 'OTHER';

interface SubjectResult {
  subject: string;
  rightCount: number;
  wrongCount: number;
  emptyCount: number;
  net: number;
}

export interface Exam {
  id: string;
  name: string;
  examType: ExamType;
  date: string;
  notes: string | null;
  totalRight: number;
  totalWrong: number;
  totalEmpty: number;
  totalNet: number;
  subjects: SubjectResult[];
}

interface ExamTypeInfo {
  examType: ExamType;
  penalty: number;
  subjects: { subject: string; questionCount: number }[];
}

const TYPE_LABELS: Record<ExamType, string> = {
  TYT: 'TYT',
  AYT: 'AYT',
  LGS: 'LGS',
  YDT: 'YDT',
  OTHER: 'Diğer',
};

interface Row {
  subject: string;
  questionCount?: number;
  right: string;
  wrong: string;
  empty: string;
}

const num = (v: string) => (v === '' ? 0 : Math.max(0, Math.floor(Number(v)) || 0));
const round2 = (n: number) => Math.round(n * 100) / 100;
const fmt = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

interface ExamsPanelProps {
  /** e.g. /api/student/exams or /api/teacher/students/{id}/exams */
  apiBase: string;
  canEdit?: boolean;
  title?: string;
  description?: string;
  /** Pull the exam list out of a non-standard response (e.g. the parent endpoint) */
  extract?: (data: unknown) => Exam[];
}

export function ExamsPanel({
  apiBase,
  canEdit = true,
  title = 'Deneme Sınavları',
  description = 'Deneme sonuçlarını kaydet, netlerin nasıl değiştiğini gör.',
  extract,
}: ExamsPanelProps) {
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [types, setTypes] = useState<ExamTypeInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [chartType, setChartType] = useState<ExamType | ''>('');
  const [editing, setEditing] = useState<Exam | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Exam | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(apiBase);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Denemeler alınamadı');
      setExams(extract ? extract(data.data) : data.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Denemeler alınamadı');
    }
  }, [apiBase, extract]);

  useEffect(() => {
    load();
    fetch('/api/exams/subjects')
      .then((r) => r.json())
      .then((d) => setTypes(d.data ?? []))
      .catch(() => undefined);
  }, [load]);

  // Default the chart to the most common exam type
  const typesPresent = useMemo(() => {
    const counts = new Map<ExamType, number>();
    (exams ?? []).forEach((e) => counts.set(e.examType, (counts.get(e.examType) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [exams]);
  const activeChartType = chartType || typesPresent[0] || '';

  const chartData = useMemo(
    () =>
      (exams ?? [])
        .filter((e) => e.examType === activeChartType)
        .map((e) => ({ label: formatDate(e.date), net: e.totalNet, name: e.name })),
    [exams, activeChartType]
  );

  async function handleDelete() {
    if (!deleting) return;
    const res = await fetch(`${apiBase}/${deleting.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Deneme silinemedi');
    }
    setDeleting(null);
    load();
  }

  const sorted = useMemo(() => [...(exams ?? [])].reverse(), [exams]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {canEdit && (
          <Button size="sm" onClick={() => setEditing('new')}>
            <Plus aria-hidden="true" />
            Deneme Ekle
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {exams === null ? (
          <Skeleton className="h-40" />
        ) : exams.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Henüz deneme kaydı yok.{canEdit ? ' "Deneme Ekle" ile ilk sonucunu gir.' : ''}
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-foreground">Net gelişimi</h3>
                {typesPresent.length > 1 && (
                  <NativeSelect
                    containerClassName="w-36"
                    value={activeChartType}
                    onChange={(e) => setChartType(e.target.value as ExamType)}
                    aria-label="Sınav türü"
                  >
                    {typesPresent.map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </div>
              {chartData.length < 2 ? (
                <p className="text-sm text-muted-foreground">
                  Grafik için aynı türden en az iki deneme gerekiyor.
                </p>
              ) : (
                <div className="h-56 w-full" role="img" aria-label={`${TYPE_LABELS[activeChartType as ExamType]} toplam net grafiği`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} allowDecimals />
                      <Tooltip
                        formatter={(v: number) => [fmt(v), 'Net']}
                        labelFormatter={(l, p) => (p?.[0]?.payload?.name ? `${p[0].payload.name} · ${l}` : l)}
                      />
                      <Line type="monotone" dataKey="net" stroke="hsl(var(--primary))" strokeWidth={2} dot />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tarih</TableHead>
                    <TableHead>Deneme</TableHead>
                    <TableHead>Tür</TableHead>
                    <TableHead className="text-right">D / Y / B</TableHead>
                    <TableHead className="text-right">Net</TableHead>
                    {canEdit && <TableHead className="w-24" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap">{formatDate(e.date)}</TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{e.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {e.subjects.map((s) => `${s.subject} ${fmt(s.net)}`).join(' · ')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{TYPE_LABELS[e.examType]}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {e.totalRight} / {e.totalWrong} / {e.totalEmpty}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{fmt(e.totalNet)}</TableCell>
                      {canEdit && (
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" aria-label="Düzenle" onClick={() => setEditing(e)}>
                              <Pencil aria-hidden="true" />
                            </Button>
                            <Button variant="ghost" size="icon" aria-label="Sil" onClick={() => setDeleting(e)}>
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>

      {editing && (
        <ExamFormDialog
          apiBase={apiBase}
          types={types}
          exam={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Denemeyi Sil"
        message={`"${deleting?.name ?? ''}" kaydını silmek istediğine emin misin? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        variant="destructive"
      />
    </Card>
  );
}

function rowsFor(types: ExamTypeInfo[], examType: ExamType, exam: Exam | null): Row[] {
  const defs = types.find((t) => t.examType === examType)?.subjects ?? [];
  const existing = new Map((exam?.examType === examType ? exam.subjects : []).map((s) => [s.subject, s]));
  const rows: Row[] = defs.map((d) => {
    const s = existing.get(d.subject);
    return {
      subject: d.subject,
      questionCount: d.questionCount,
      right: s ? String(s.rightCount) : '',
      wrong: s ? String(s.wrongCount) : '',
      empty: s ? String(s.emptyCount) : '',
    };
  });
  // Custom subjects (OTHER exams, or extra subjects saved earlier)
  existing.forEach((s, subject) => {
    if (!defs.some((d) => d.subject === subject)) {
      rows.push({ subject, right: String(s.rightCount), wrong: String(s.wrongCount), empty: String(s.emptyCount) });
    }
  });
  if (rows.length === 0) rows.push({ subject: '', right: '', wrong: '', empty: '' });
  return rows;
}

function ExamFormDialog({
  apiBase,
  types,
  exam,
  onClose,
  onSaved,
}: {
  apiBase: string;
  types: ExamTypeInfo[];
  exam: Exam | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [examType, setExamType] = useState<ExamType>(exam?.examType ?? 'TYT');
  const [name, setName] = useState(exam?.name ?? '');
  const [date, setDate] = useState(exam?.date ?? todayISO());
  const [notes, setNotes] = useState(exam?.notes ?? '');
  const [rows, setRows] = useState<Row[]>(() => rowsFor(types, exam?.examType ?? 'TYT', exam));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subject definitions may arrive after the dialog opens
  useEffect(() => {
    if (types.length) setRows(rowsFor(types, examType, exam));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [types]);

  const penalty = types.find((t) => t.examType === examType)?.penalty ?? (examType === 'LGS' ? 1 / 3 : 0.25);
  const isCustom = examType === 'OTHER';

  function changeType(t: ExamType) {
    setExamType(t);
    setRows(rowsFor(types, t, exam));
  }

  function update(i: number, key: keyof Row, value: string) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  }

  const rowNet = (r: Row) => round2(num(r.right) - num(r.wrong) * penalty);
  const rowOver = (r: Row) =>
    r.questionCount !== undefined && num(r.right) + num(r.wrong) + num(r.empty) > r.questionCount;
  const totalNet = round2(rows.reduce((a, r) => a + rowNet(r), 0));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const results = rows
      .filter((r) => r.subject.trim() && (r.right !== '' || r.wrong !== '' || r.empty !== ''))
      .map((r) => ({
        subject: r.subject.trim(),
        rightCount: num(r.right),
        wrongCount: num(r.wrong),
        emptyCount: num(r.empty),
      }));
    if (!name.trim()) return setError('Deneme adı zorunludur');
    if (results.length === 0) return setError('En az bir dersin sonucunu gir');
    if (rows.some(rowOver)) return setError('Bazı derslerde cevap sayısı soru sayısını aşıyor');

    setSaving(true);
    try {
      const res = await fetch(exam ? `${apiBase}/${exam.id}` : apiBase, {
        method: exam ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), examType, date, notes: notes || null, results }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Deneme kaydedilemedi');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deneme kaydedilemedi');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{exam ? 'Denemeyi Düzenle' : 'Deneme Ekle'}</DialogTitle>
          <DialogDescription>
            Net = doğru − yanlış × {examType === 'LGS' ? '1/3' : isCustom ? '0 (ceza yok)' : '1/4'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2 sm:col-span-1">
              <Label htmlFor="exam-type">Tür</Label>
              <NativeSelect id="exam-type" value={examType} onChange={(e) => changeType(e.target.value as ExamType)}>
                {(Object.keys(TYPE_LABELS) as ExamType[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2 sm:col-span-1">
              <Label htmlFor="exam-name">Deneme adı</Label>
              <Input id="exam-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Örn. 3D TYT-5" required />
            </div>
            <div className="space-y-2 sm:col-span-1">
              <Label htmlFor="exam-date">Tarih</Label>
              <Input id="exam-date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} required />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ders</TableHead>
                  <TableHead className="w-20">Doğru</TableHead>
                  <TableHead className="w-20">Yanlış</TableHead>
                  <TableHead className="w-20">Boş</TableHead>
                  <TableHead className="w-16 text-right">Net</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      {r.questionCount !== undefined ? (
                        <span className="text-sm">
                          {r.subject} <span className="text-muted-foreground">({r.questionCount})</span>
                        </span>
                      ) : (
                        <Input
                          aria-label="Ders adı"
                          value={r.subject}
                          onChange={(e) => update(i, 'subject', e.target.value)}
                          placeholder="Ders"
                        />
                      )}
                    </TableCell>
                    {(['right', 'wrong', 'empty'] as const).map((k) => (
                      <TableCell key={k}>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          aria-label={`${r.subject || 'Ders'} ${k === 'right' ? 'doğru' : k === 'wrong' ? 'yanlış' : 'boş'}`}
                          aria-invalid={rowOver(r)}
                          value={r[k]}
                          onChange={(e) => update(i, k, e.target.value)}
                        />
                      </TableCell>
                    ))}
                    <TableCell className="text-right tabular-nums">{fmt(rowNet(r))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {isCustom && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRows((p) => [...p, { subject: '', right: '', wrong: '', empty: '' }])}
            >
              <Plus aria-hidden="true" /> Ders ekle
            </Button>
          )}
          <p className="text-right text-sm font-semibold text-foreground">Toplam net: {fmt(totalNet)}</p>

          <div className="space-y-2">
            <Label htmlFor="exam-notes">Not (isteğe bağlı)</Label>
            <Textarea id="exam-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              İptal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
