import { NextResponse } from 'next/server';
import { ensureStore, resolveGoogleMapsUrl } from '@/lib/review-ai/store';
import { maskKey } from '@/lib/review-ai/helpers';

export async function GET() {
  const store = ensureStore();
  const envKey = (process.env.GEMINI_API_KEY || '').trim();
  const storedKey = (store.geminiApiKey || '').trim();

  return NextResponse.json({
    activeLocationId: store.activeLocationId,
    geminiModel: store.geminiModel || 'gemini-3.8-flash',
    hasStoredGeminiKey: Boolean(storedKey),
    hasEnvGeminiKey: Boolean(envKey),
    maskedGeminiKey: maskKey(storedKey || envKey),
    locations: store.locations.map((loc) => ({
      ...loc,
      resolvedReviewUrl: resolveGoogleMapsUrl(loc),
    })),
    analytics: store.analytics,
  });
}
