import { z } from 'zod/v4';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { AI_FALLBACK_BETA, AI_MODEL, AiRefusalError, getAiClient } from './client';
import type { StudentContext, TopicCatalog } from './student-context';

/** What the model returns. Bounds are enforced after parsing (see sanitizeSuggestions). */
export const aiSuggestionOutputSchema = z.object({
  overview: z.string(),
  suggestions: z.array(
    z.object({
      topicId: z.string(),
      resourceId: z.string().nullable(),
      questionCount: z.number(),
      dailyTarget: z.number(),
      offsetDays: z.number(),
      examMode: z.boolean(),
      reason: z.string(),
    })
  ),
});

export type AiSuggestionOutput = z.infer<typeof aiSuggestionOutputSchema>;

export interface AssignmentSuggestion {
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

const SYSTEM_PROMPT = `Sen Türkiye'de özel ders veren bir öğretmenin asistanısın. Öğrencinin çalışma verisine bakıp öğretmene önümüzdeki 1-2 hafta için ödev önerileri hazırlarsın. Öğretmen her öneriyi inceleyip onaylamadan hiçbir şey öğrenciye atanmaz.

Kurallar:
- Yalnızca katalogdaki topicId ve resourceId değerlerini kullan. Kaynak seçmeyeceksen resourceId null olsun; seçtiğin kaynak o konuya ait olmalı.
- Öncelik: doğruluğu düşük konular (özellikle %70 altı), uzun süredir çalışılmayan konular, deneme sınavlarında neti düşük dersler. İyi giden konuları tekrar için az soruyla önerebilirsin.
- Öğrencinin son dönem günlük soru temposunu dikkate al; günlük hedefleri gerçekçi tut (toplam günlük yük tempodan çok yüksek olmasın).
- Zaten aktif ödevi olan bir konuyu yeniden önerme, gerekmedikçe.
- 2 ile 6 arası öneri ver. offsetDays, öneri başlangıç tarihinden itibaren kaç gün sonra başlayacağını belirtir (0-13).
- questionCount 20-2000, dailyTarget 10-300 arasında olsun. examMode yalnızca deneme hazırlığı amaçlı karışık tekrar ödevleri için true olsun.
- reason ve overview Türkçe, kısa ve öğretmene hitaben yazılsın (1-2 cümle). Veride olmayan bir şey uydurma.`;

export async function generateAssignmentSuggestions(context: StudentContext, catalog: TopicCatalog) {
  const client = getAiClient();
  const { teacherId: _teacherId, ...studentData } = context;
  const response = await client.beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: [AI_FALLBACK_BETA],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(aiSuggestionOutputSchema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Öğrenci verisi (JSON):\n${JSON.stringify(studentData)}\n\nAtanabilir konu kataloğu (JSON):\n${JSON.stringify(catalog)}\n\nBu öğrenci için ödev önerilerini hazırla.`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') throw new AiRefusalError();
  if (!response.parsed_output) throw new Error('AI response could not be parsed');
  return sanitizeSuggestions(response.parsed_output, catalog);
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/** Drop anything outside the catalog and clamp numbers to sane bounds. */
export function sanitizeSuggestions(output: AiSuggestionOutput, catalog: TopicCatalog) {
  const byTopic = new Map(catalog.map((t) => [t.topicId, t]));
  const seen = new Set<string>();
  const suggestions: AssignmentSuggestion[] = [];
  for (const s of output.suggestions) {
    const topic = byTopic.get(s.topicId);
    if (!topic) continue;
    const key = `${s.topicId}:${s.resourceId ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const resource = s.resourceId ? topic.resources.find((r) => r.resourceId === s.resourceId) : undefined;
    suggestions.push({
      topicId: topic.topicId,
      lesson: topic.lesson,
      topic: topic.topic,
      resourceId: resource?.resourceId ?? null,
      resourceName: resource?.name ?? null,
      questionCount: clamp(s.questionCount, 1, 5000),
      dailyTarget: clamp(s.dailyTarget, 1, 1000),
      offsetDays: clamp(s.offsetDays, 0, 60),
      examMode: Boolean(s.examMode),
      reason: s.reason.slice(0, 500),
    });
    if (suggestions.length >= 8) break;
  }
  return { overview: output.overview.slice(0, 1500), suggestions };
}
