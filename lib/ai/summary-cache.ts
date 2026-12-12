import { todayISO } from '@/lib/date-utils';

const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { summary: string; generatedAt: string; expires: number }>();

const keyOf = (studentId: string, audience: string) => `${studentId}:${audience}:${todayISO()}`;

export function getCachedSummary(studentId: string, audience: string) {
  const hit = cache.get(keyOf(studentId, audience));
  if (!hit || hit.expires < Date.now()) return null;
  return { summary: hit.summary, generatedAt: hit.generatedAt };
}

export function setCachedSummary(studentId: string, audience: string, summary: string) {
  if (cache.size > 2000) cache.clear();
  const entry = { summary, generatedAt: new Date().toISOString() };
  cache.set(keyOf(studentId, audience), { ...entry, expires: Date.now() + TTL_MS });
  return entry;
}

export function __clearSummaryCache() {
  cache.clear();
}
