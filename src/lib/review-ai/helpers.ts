import type { ReviewStore } from './types';

export function hasActiveGeminiKey(store: ReviewStore): boolean {
  return Boolean((store.geminiApiKey || process.env.GEMINI_API_KEY || '').trim());
}

export function maskKey(key?: string): string {
  const clean = (key || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}
