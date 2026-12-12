'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Play, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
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
import { Skeleton } from '@/components/ui/skeleton';
import { todayISO } from '@/lib/date-utils';

interface Student {
  id: string;
  username: string;
}

interface TemplateItem {
  id: string;
  questionCount: number;
  dailyTarget: number;
  examMode: boolean;
  offsetDays: number;
  topic?: { id: string; name: string; lesson: { id: string; name: string } } | null;
}

interface Template {
  id: string;
  name: string;
  description: string | null;
  durationDays: number;
  items: TemplateItem[];
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'İşlem başarısız');
  return data.data as T;
}

function StudentPicker({
  students,
  selected,
  onChange,
  exclude,
}: {
  students: Student[];
  selected: string[];
  onChange: (ids: string[]) => void;
  exclude?: string;
}) {
  const list = students.filter((s) => s.id !== exclude);
  const all = list.length > 0 && list.every((s) => selected.includes(s.id));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Öğrenciler</Label>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto p-0"
          onClick={() => onChange(all ? [] : list.map((s) => s.id))}
        >
          {all ? 'Seçimi kaldır' : 'Tümünü seç'}
        </Button>
      </div>
      <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border p-2">
        {list.length === 0 && <p className="text-sm text-muted-foreground">Öğrenci yok.</p>}
        {list.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={selected.includes(s.id)}
              onChange={(e) =>
                onChange(e.target.checked ? [...selected, s.id] : selected.filter((id) => id !== s.id))
              }
            />
            {s.username}
          </label>
        ))}
      </div>
    </div>
  );
}

export function TemplatesPageClient() {
  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [applying, setApplying] = useState<Template | null>(null);
  const [deleting, setDeleting] = useState<Template | null>(null);
  const [creating, setCreating] = useState(false);
  const [copying, setCopying] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([
        api<Template[]>('/api/teacher/templates'),
        api<Student[]>('/api/teacher/students'),
      ]);
      setTemplates(t);
      setStudents(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Şablonlar alınamadı');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove() {
    if (!deleting) return;
    try {
      await api(`/api/teacher/templates/${deleting.id}`, { method: 'DELETE' });
      setNotice(`"${deleting.name}" silindi.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Şablon silinemedi');
    }
    setDeleting(null);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => setCopying(true)}>
          <Copy aria-hidden="true" />
          Planı Öğrenciler Arasında Kopyala
        </Button>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" />
          Öğrencinin Planından Şablon Oluştur
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert variant="success">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Plan Şablonları</CardTitle>
          <CardDescription>
            Bir öğrencinin ödev planını şablon olarak kaydedin, sonra tek tıkla başka öğrencilere uygulayın.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {templates === null ? (
            <Skeleton className="h-24" />
          ) : templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Henüz şablon yok. &quot;Öğrencinin Planından Şablon Oluştur&quot; ile başlayın.
            </p>
          ) : (
            <ul className="divide-y">
              {templates.map((t) => (
                <li key={t.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      className="flex items-center gap-2 text-left"
                      onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                      aria-expanded={expanded === t.id}
                    >
                      {expanded === t.id ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span className="font-medium text-foreground">{t.name}</span>
                      <Badge variant="secondary">{t.items.length} ödev</Badge>
                      <Badge variant="outline">{t.durationDays} gün</Badge>
                    </button>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => setApplying(t)}>
                        <Play aria-hidden="true" />
                        Uygula
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Sil" onClick={() => setDeleting(t)}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  {t.description && <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>}
                  {expanded === t.id && (
                    <ol className="mt-3 space-y-1 border-l pl-4 text-sm">
                      {t.items.map((i) => (
                        <li key={i.id} className="text-foreground">
                          <span className="text-muted-foreground">{i.offsetDays + 1}. gün:</span>{' '}
                          {i.topic ? `${i.topic.lesson.name} › ${i.topic.name}` : 'Konu'} · {i.questionCount} soru ·{' '}
                          {i.dailyTarget} soru/gün{i.examMode ? ' · Sınav modu' : ''}
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {applying && (
        <ApplyDialog
          template={applying}
          students={students}
          onClose={() => setApplying(null)}
          onDone={(msg) => {
            setApplying(null);
            setNotice(msg);
          }}
        />
      )}
      {creating && (
        <FromStudentDialog
          students={students}
          onClose={() => setCreating(false)}
          onDone={(msg) => {
            setCreating(false);
            setNotice(msg);
            load();
          }}
        />
      )}
      {copying && (
        <CopyDialog
          students={students}
          onClose={() => setCopying(false)}
          onDone={(msg) => {
            setCopying(false);
            setNotice(msg);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title="Şablonu Sil"
        message={`"${deleting?.name ?? ''}" şablonunu silmek istediğinize emin misiniz? Daha önce oluşturulan ödevler etkilenmez.`}
        confirmText="Sil"
        variant="destructive"
      />
    </div>
  );
}

function ApplyDialog({
  template,
  students,
  onClose,
  onDone,
}: {
  template: Template;
  students: Student[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(todayISO());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ created: number; students: number }>(`/api/teacher/templates/${template.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ studentIds: selected, startDate }),
      });
      onDone(`"${template.name}" ${r.students} öğrenciye uygulandı, ${r.created} ödev oluşturuldu.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şablon uygulanamadı');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Şablonu Uygula</DialogTitle>
          <DialogDescription>
            &quot;{template.name}&quot; seçilen öğrencilere, başlangıç tarihinden itibaren eklenir ({template.durationDays} gün).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <StudentPicker students={students} selected={selected} onChange={setSelected} />
          <div className="space-y-2">
            <Label htmlFor="apply-start">Başlangıç tarihi</Label>
            <Input id="apply-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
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
            <Button type="submit" disabled={busy || selected.length === 0}>
              {busy ? 'Uygulanıyor...' : `Uygula (${selected.length})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FromStudentDialog({
  students,
  onClose,
  onDone,
}: {
  students: Student[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const t = await api<Template>('/api/teacher/templates/from-student', {
        method: 'POST',
        body: JSON.stringify({ studentId, name, fromDate: fromDate || undefined }),
      });
      onDone(`"${t.name}" şablonu ${t.items.length} ödevle oluşturuldu.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şablon oluşturulamadı');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Öğrencinin Planından Şablon Oluştur</DialogTitle>
          <DialogDescription>
            Öğrencinin ödevleri, aralarındaki gün farkı korunarak şablona kaydedilir.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tpl-student">Öğrenci</Label>
            <NativeSelect id="tpl-student" value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
              <option value="">Bir öğrenci seçin</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.username}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tpl-name">Şablon adı</Label>
            <Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Örn. TYT Matematik 8 hafta" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tpl-from">Şu tarihten sonra biten ödevler (isteğe bağlı)</Label>
            <Input id="tpl-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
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
            <Button type="submit" disabled={busy || !studentId || !name.trim()}>
              {busy ? 'Oluşturuluyor...' : 'Oluştur'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CopyDialog({
  students,
  onClose,
  onDone,
}: {
  students: Student[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [fromId, setFromId] = useState('');
  const [toIds, setToIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(todayISO());
  const [includePast, setIncludePast] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ created: number; students: number }>('/api/teacher/assignments/copy', {
        method: 'POST',
        body: JSON.stringify({ fromStudentId: fromId, toStudentIds: toIds, startDate, includePast }),
      });
      onDone(`Plan ${r.students} öğrenciye kopyalandı, ${r.created} ödev oluşturuldu.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ödevler kopyalanamadı');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Planı Kopyala</DialogTitle>
          <DialogDescription>
            Bir öğrencinin güncel ve gelecek ödevlerini, seçtiğiniz başlangıç tarihinden itibaren diğer öğrencilere kopyalar.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="copy-from">Kaynak öğrenci</Label>
            <NativeSelect id="copy-from" value={fromId} onChange={(e) => setFromId(e.target.value)} required>
              <option value="">Bir öğrenci seçin</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.username}
                </option>
              ))}
            </NativeSelect>
          </div>
          <StudentPicker students={students} selected={toIds} onChange={setToIds} exclude={fromId} />
          <div className="space-y-2">
            <Label htmlFor="copy-start">Başlangıç tarihi</Label>
            <Input id="copy-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
            />
            Geçmiş ödevleri de kopyala
          </label>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              İptal
            </Button>
            <Button type="submit" disabled={busy || !fromId || toIds.length === 0}>
              {busy ? 'Kopyalanıyor...' : `Kopyala (${toIds.length})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
