import { NextRequest, NextResponse } from 'next/server';
import { ensureStore, getLocation, resolveGoogleMapsUrl, saveStore } from '@/lib/review-ai/store';
import { generateSeoReview } from '@/lib/review-ai/seoGenerator';
import type { ReviewTone } from '@/lib/review-ai/types';

export async function POST(request: NextRequest) {
  try {
    const store = ensureStore();
    const body = (await request.json().catch(() => ({}))) as {
      locationId?: string;
      categories?: string[];
      tone?: ReviewTone;
      highlight?: string;
      rating?: number;
    };

    const {
      locationId,
      categories = [],
      tone = 'natural',
      highlight = '',
      rating = 5,
    } = body;

    const loc = getLocation(store, locationId);
    const validCategories = Array.isArray(categories) ? categories : [];

    const result = await generateSeoReview({
      location: loc,
      categoryIds: validCategories,
      tone,
      highlight,
      rating: Number(rating) || 5,
      apiKey: store.geminiApiKey,
      model: store.geminiModel,
    });

    store.analytics.totalGenerated += 1;
    if (result.provider === 'gemini') {
      store.analytics.geminiCount += 1;
    } else {
      store.analytics.builtinCount += 1;
    }
    for (const catId of validCategories) {
      store.analytics.categoryCounts[catId] = (store.analytics.categoryCounts[catId] || 0) + 1;
    }
    saveStore(store);

    return NextResponse.json({
      review: result.review,
      provider: result.provider,
      seoKeywordsUsed: result.seoKeywordsUsed,
      fallbackReason: 'fallbackReason' in result ? result.fallbackReason || null : null,
      googleMapsReviewUrl: resolveGoogleMapsUrl(loc),
    });
  } catch (err) {
    console.error('[API /api/review-ai/generate]', err);
    return NextResponse.json(
      { error: 'Failed to generate review. Please try again.' },
      { status: 500 }
    );
  }
}
