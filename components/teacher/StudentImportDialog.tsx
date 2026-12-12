'use client';

import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface RowResult {
  row: number;
  username: string;
  status: 'created' | 'ready' | 'error';
  password?: string;
  parentUsername?: string;
  parentPassword?: string;
  error?: string;
}

const SAMPLE = 'kullanici_adi;sifre;veli_kullanici_adi;veli_sifre\nali.yilmaz;;ayse.yilmaz;\nzeynep.kaya;Zeynep2026;;\n';

function downloadText(filename: string, text: string) {
  const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Bulk-create students (and optionally their parents) from a CSV file. */
export function StudentImportDialog({ onImported }: { onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [csv, setCsv] = useState('');
  const [results, setResults] = useState<RowResult[] | null>(null);
  const [created, setCreated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setCsv('');
    setResults(null);
    setCreated(false);
    setError(null);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setCsv(await file.text());
    setResults(null);
    setCreated(false);
  }

  async function send(dryRun: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/teacher/students/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv, dryRun }),
      });
      const data = await res.json();
      if (data.data?.results) setResults(data.data.results);
      if (!res.ok) throw new Error(data.error || 'Öğrenciler içe aktarılamadı');
      if (!dryRun) {
        setCreated(true);
        onImported();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Öğrenciler içe aktarılamadı');
    } finally {
      setBusy(false);
    }
  }

  const errors = results?.filter((r) => r.status === 'error').length ?? 0;
  const withPasswords = results?.filter((r) => r.password || r.parentPassword) ?? [];

  function downloadCredentials() {
    const lines = ['kullanici_adi;sifre;veli_kullanici_adi;veli_sifre'];
    for (const r of results ?? []) {
      lines.push([r.username, r.password ?? '(dosyadaki)', r.parentUsername ?? '', r.parentPassword ?? (r.parentUsername ? '(mevcut/dosyadaki)' : '')].join(';'));
    }
    downloadText('ogrenci-hesaplari.csv', lines.join('\n'));
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload aria-hidden="true" />
        CSV ile İçe Aktar
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) reset();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Öğrencileri CSV ile İçe Aktar</DialogTitle>
            <DialogDescription>
              Sütunlar: kullanici_adi, sifre, veli_kullanici_adi, veli_sifre (virgül veya noktalı virgül).
              Şifre boşsa otomatik üretilir. Veli sütunları isteğe bağlıdır; mevcut velinizin kullanıcı adını
              yazarsanız öğrenciye bağlanır.
            </DialogDescription>
          </DialogHeader>

          {!created && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="csv-file" className="sr-only">
                  CSV dosyası
                </Label>
                <input
                  id="csv-file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => onFile(e.target.files?.[0])}
                  className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-secondary-foreground"
                />
                <Button type="button" variant="ghost" size="sm" onClick={() => downloadText('ornek-ogrenciler.csv', SAMPLE)}>
                  <Download aria-hidden="true" />
                  Örnek dosya
                </Button>
              </div>
              <Textarea
                aria-label="CSV içeriği"
                rows={6}
                value={csv}
                onChange={(e) => {
                  setCsv(e.target.value);
                  setResults(null);
                }}
                placeholder={SAMPLE}
                className="font-mono text-xs"
              />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {created && (
            <Alert variant="success">
              <AlertDescription>
                {results?.length ?? 0} öğrenci oluşturuldu.
                {withPasswords.length > 0 &&
                  ' Otomatik üretilen şifreler yalnızca şimdi gösteriliyor; hesap listesini indirip saklayın.'}
              </AlertDescription>
            </Alert>
          )}

          {results && (
            <div className="max-h-72 overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Öğrenci</TableHead>
                    <TableHead>Veli</TableHead>
                    <TableHead>Durum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r) => (
                    <TableRow key={r.row}>
                      <TableCell>{r.row}</TableCell>
                      <TableCell>
                        <div>{r.username || '—'}</div>
                        {r.password && <div className="font-mono text-xs text-muted-foreground">{r.password}</div>}
                      </TableCell>
                      <TableCell>
                        <div>{r.parentUsername || '—'}</div>
                        {r.parentPassword && (
                          <div className="font-mono text-xs text-muted-foreground">{r.parentPassword}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        {r.status === 'error' ? (
                          <span className="text-sm text-destructive">{r.error}</span>
                        ) : r.status === 'created' ? (
                          <Badge variant="success">Oluşturuldu</Badge>
                        ) : (
                          <Badge variant="secondary">Hazır</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <DialogFooter>
            {created ? (
              <>
                <Button variant="outline" onClick={downloadCredentials}>
                  <Download aria-hidden="true" />
                  Hesap listesini indir
                </Button>
                <Button onClick={() => setOpen(false)}>Kapat</Button>
              </>
            ) : (
              <>
                <Button variant="outline" disabled={!csv.trim() || busy} onClick={() => send(true)}>
                  Önizle
                </Button>
                <Button disabled={!csv.trim() || busy || !results || errors > 0} onClick={() => send(false)}>
                  {busy ? 'İşleniyor...' : `İçe Aktar${results ? ` (${results.length})` : ''}`}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
