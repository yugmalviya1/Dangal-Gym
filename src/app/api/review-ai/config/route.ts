import { NextRequest, NextResponse } from 'next/server';
import { ensureStore, getLocation, resolveGoogleMapsUrl } from '@/lib/review-ai/store';
import { hasActiveGeminiKey } from '@/lib/review-ai/helpers';

export async function GET(request: NextRequest) {
  const store = ensureStore();
  const locParam = request.nextUrl.searchParams.get('loc');
  const loc = getLocation(store, locParam);
  const googleMapsReviewUrl = resolveGoogleMapsUrl(loc);
  const needsPlaceSetup =
    !(loc.googlePlaceId || '').trim() &&
    (!loc.googleReviewUrl || loc.googleReviewUrl.includes('google.com/maps/search'));

  return NextResponse.json({
    location: {
      id: loc.id,
      name: loc.name,
      legalName: loc.legalName,
      tagline: loc.tagline,
      address: loc.address,
      city: loc.city,
      neighborhood: loc.neighborhood,
      phone: loc.phone,
      timings: loc.timings,
      categories: loc.categories || [],
      seoKeywords: loc.seoKeywords || [],
    },
    locationsSummary: store.locations.map((l) => ({
      id: l.id,
      name: l.name,
      city: l.city,
    })),
    googleMapsReviewUrl,
    needsPlaceSetup,
    aiMode: hasActiveGeminiKey(store) ? 'gemini' : 'builtin-seo',
  });
}
