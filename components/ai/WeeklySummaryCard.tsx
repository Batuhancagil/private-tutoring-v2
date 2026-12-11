'use client';

import { Fragment, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useAiEnabled } from './useAiEnabled';

/** Renders **bold** inside a line. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <strong key={i} className="font-semibold text-foreground">{p.slice(2, -2)}</strong>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        )
      )}
    </>
  );
}

/** Minimal renderer for the summary format (paragraphs, "- " bullets, **bold**). */
export function SummaryText({ text }: { text: string }) {
  const blocks: { type: 'p' | 'ul'; lines: string[] }[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[-*•]\s+/.test(line);
    const content = line.replace(/^[-*•]\s+/, '');
    const last = blocks[blocks.length - 1];
    if (bullet) {
      if (last?.type === 'ul') last.lines.push(content);
      else blocks.push({ type: 'ul', lines: [content] });
    } else {
      blocks.push({ type: 'p', lines: [content] });
    }
  }
  return (
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
      {blocks.map((b, i) =>
        b.type === 'ul' ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.lines.map((l, j) => (
              <li key={j}><Inline text={l} /></li>
            ))}
          </ul>
        ) : (
          <p key={i}><Inline text={b.lines[0]} /></p>
        )
      )}
    </div>
  );
}

/**
 * AI weekly summary. The server picks the tone from the signed-in role
 * (teacher, parent or the student). Hidden when AI is not configured.
 */
export function WeeklySummaryCard({
  studentId,
  description = 'Son haftanın yapay zekâ ile hazırlanmış özeti',
}: {
  studentId?: string;
  description?: string;
}) {
  const enabled = useAiEnabled();
  const [summary, setSummary] = useState<{ summary: string; generatedAt: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!enabled) return null;

  async function generate(refresh = false) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/weekly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, refresh }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Özet oluşturulamadı');
      setSummary(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Özet oluşturulamadı');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Haftalık Özet
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {summary && (
          <Button variant="ghost" size="sm" onClick={() => generate(true)} disabled={loading}>
            <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Yenile
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {loading && !summary ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-9/12" />
            <Skeleton className="h-4 w-10/12" />
          </div>
        ) : summary ? (
          <>
            <SummaryText text={summary.summary} />
            <p className="mt-3 text-[11px] text-muted-foreground">
              Yapay zekâ ile oluşturuldu · {new Date(summary.generatedAt).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}. Rakamları kontrol etmeyi unutmayın.
            </p>
          </>
        ) : (
          <Button onClick={() => generate(false)} disabled={loading}>
            <Sparkles className="h-4 w-4" />
            Özeti oluştur
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
