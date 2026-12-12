import { AI_FALLBACK_BETA, AI_MODEL, AiRefusalError, getAiClient } from './client';
import type { StudentContext } from './student-context';

export type SummaryAudience = 'teacher' | 'parent' | 'student';

const AUDIENCE_GUIDE: Record<SummaryAudience, string> = {
  teacher:
    'Okuyucu öğrencinin öğretmeni. Profesyonel ve kısa yaz; dikkat edilmesi gereken konuları ve somut bir sonraki adımı belirt.',
  parent:
    'Okuyucu öğrencinin velisi. Sade, sıcak ve yapıcı bir dille yaz; teknik terim kullanma, velinin evde nasıl destek olabileceğine dair bir öneri ekle.',
  student:
    'Okuyucu öğrencinin kendisi. Motive edici ama dürüst yaz, "sen" diye hitap et; bu hafta odaklanması gereken bir-iki şeyi söyle.',
};

const SYSTEM_PROMPT = `Sen bir özel ders platformunda haftalık çalışma özeti yazan asistansın. Sana bir öğrencinin son haftalardaki çalışma verisi JSON olarak verilir.

Türkçe, en fazla 180 kelimelik bir özet yaz. Biçim:
- Bir giriş cümlesi (genel tablo).
- "Öne çıkanlar" başlığıyla 2-3 madde (sayılarla).
- "Dikkat edilecekler" başlığıyla 1-3 madde.
- Tek cümlelik bir öneri.
Başlıklar için **kalın** yazı ve maddeler için "- " kullan; başka Markdown kullanma.
Yalnızca verideki bilgileri kullan, rakam uydurma. Veri yoksa veya çok azsa bunu açıkça söyle.`;

export async function generateWeeklySummary(context: StudentContext, audience: SummaryAudience) {
  const client = getAiClient();
  const { teacherId: _teacherId, ...studentData } = context;
  const response = await client.beta.messages.create({
    model: AI_MODEL,
    max_tokens: 4000,
    betas: [AI_FALLBACK_BETA],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: `${SYSTEM_PROMPT}\n\n${AUDIENCE_GUIDE[audience]}`,
    messages: [
      {
        role: 'user',
        content: `Bugün: ${context.today}. Son 7 günü özetle; önceki haftalarla karşılaştırma için verinin tamamını kullanabilirsin.\n\n${JSON.stringify(studentData)}`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') throw new AiRefusalError();
  const text = response.content
    .map((b) => (b.type === 'text' ? b.text : ''))
    .join('')
    .trim();
  if (!text) throw new Error('Empty AI response');
  return text;
}
