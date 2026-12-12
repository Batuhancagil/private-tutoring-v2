import Anthropic from '@anthropic-ai/sdk';

/**
 * AI features are optional: they turn on when ANTHROPIC_API_KEY is set.
 * AI_MODEL can override the model (default Claude Opus 5.5).
 */
export const AI_MODEL = process.env.AI_MODEL || 'claude-opus-5-5';

/** Server-side fallback on a policy decline, routed by refusal category. */
export const AI_FALLBACK_BETA = 'server-side-fallback-2026-07-01';

export class AiDisabledError extends Error {
  constructor() {
    super('AI features are not configured');
    this.name = 'AiDisabledError';
  }
}

export class AiRefusalError extends Error {
  constructor() {
    super('The model declined this request');
    this.name = 'AiRefusalError';
  }
}

let client: Anthropic | null = null;

export function isAiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function getAiClient(): Anthropic {
  if (!isAiEnabled()) throw new AiDisabledError();
  if (!client) client = new Anthropic({ timeout: 120_000, maxRetries: 2 });
  return client;
}

/** For tests. */
export function __setAiClient(c: Anthropic | null) {
  client = c;
}
