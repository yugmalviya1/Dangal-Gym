import { NextRequest, NextResponse } from 'next/server';
import { ensureStore, saveStore } from '@/lib/review-ai/store';
import { hasActiveGeminiKey, maskKey } from '@/lib/review-ai/helpers';

export async function PUT(request: NextRequest) {
  const store = ensureStore();
  const body = (await request.json().catch(() => ({}))) as {
    activeLocationId?: string;
    geminiApiKey?: string;
    clearGeminiKey?: boolean;
    geminiModel?: string;
  };
  const { activeLocationId, geminiApiKey, clearGeminiKey, geminiModel } = body;

  if (activeLocationId && store.locations.some((l) => l.id === activeLocationId)) {
    store.activeLocationId = activeLocationId;
  }
  if (geminiModel && typeof geminiModel === 'string') {
    store.geminiModel = geminiModel.trim();
  }
  if (clearGeminiKey) {
    store.geminiApiKey = '';
  } else if (typeof geminiApiKey === 'string' && geminiApiKey.trim()) {
    store.geminiApiKey = geminiApiKey.trim();
  }

  saveStore(store);
  return NextResponse.json({
    ok: true,
    aiMode: hasActiveGeminiKey(store) ? 'gemini' : 'builtin-seo',
    maskedGeminiKey: maskKey(store.geminiApiKey || process.env.GEMINI_API_KEY),
  });
}
