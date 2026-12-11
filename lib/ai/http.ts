import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { AiDisabledError, AiRefusalError } from './client';
import { rateLimit } from '@/lib/rate-limit';

/** AI calls cost money: at most 30 per user per hour. */
export function checkAiRateLimit(userId: string): NextResponse | null {
  const rl = rateLimit(`ai:${userId}`, 30, 60 * 60 * 1000);
  if (rl.allowed) return null;
  return NextResponse.json(
    { error: 'Çok fazla AI isteği yapıldı. Lütfen biraz sonra tekrar deneyin.' },
    { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
  );
}

/** Map AI failures to a Turkish error response; returns null for unknown errors. */
export function aiErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof AiDisabledError) {
    return NextResponse.json({ error: 'AI özellikleri bu sunucuda etkin değil.' }, { status: 503 });
  }
  if (error instanceof AiRefusalError) {
    return NextResponse.json({ error: 'AI bu isteği yanıtlayamadı. Lütfen daha sonra tekrar deneyin.' }, { status: 422 });
  }
  if (error instanceof Anthropic.RateLimitError) {
    return NextResponse.json({ error: 'AI servisi şu anda yoğun. Lütfen biraz sonra tekrar deneyin.' }, { status: 503 });
  }
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return NextResponse.json({ error: 'AI servisi yapılandırması hatalı (API anahtarı).' }, { status: 503 });
  }
  if (error instanceof Anthropic.APIConnectionError || error instanceof Anthropic.InternalServerError) {
    return NextResponse.json({ error: 'AI servisine ulaşılamadı. Lütfen tekrar deneyin.' }, { status: 503 });
  }
  return null;
}
