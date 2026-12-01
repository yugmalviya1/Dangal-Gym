import { NextRequest, NextResponse } from 'next/server';
import { ensureStore, resolveGoogleMapsUrl, saveStore } from '@/lib/review-ai/store';
import type { GymLocationConfig, ReviewCategory } from '@/lib/review-ai/types';

export async function PUT(request: NextRequest) {
  const store = ensureStore();
  const incoming = (await request.json().catch(() => ({}))) as Partial<GymLocationConfig>;
  if (!incoming.id || !incoming.name) {
    return NextResponse.json({ error: 'Location id and name are required.' }, { status: 400 });
  }

  const sanitized: GymLocationConfig = {
    id: String(incoming.id).trim(),
    name: String(incoming.name).trim(),
    legalName: String(incoming.legalName || '').trim(),
    tagline: String(incoming.tagline || '').trim(),
    address: String(incoming.address || '').trim(),
    city: String(incoming.city || '').trim(),
    neighborhood: String(incoming.neighborhood || '').trim(),
    phone: String(incoming.phone || '').trim(),
    timings: String(incoming.timings || '').trim(),
    googlePlaceId: String(incoming.googlePlaceId || '').trim(),
    googleReviewUrl: String(incoming.googleReviewUrl || '').trim(),
    seoKeywords: Array.isArray(incoming.seoKeywords)
      ? incoming.seoKeywords.map((k) => String(k).trim()).filter(Boolean)
      : [],
    categories: Array.isArray(incoming.categories)
      ? incoming.categories
          .filter((c): c is ReviewCategory => Boolean(c && c.label))
          .map((c) => ({
            id: String(c.id || c.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 40),
            label: String(c.label).trim(),
            icon: String(c.icon || 'sparkles'),
            seoTerms: Array.isArray(c.seoTerms)
              ? c.seoTerms.map((t) => String(t).trim()).filter(Boolean)
              : [String(c.label).trim().toLowerCase()],
          }))
      : [],
  };

  const idx = store.locations.findIndex((l) => l.id === sanitized.id);
  if (idx >= 0) {
    store.locations[idx] = sanitized;
  } else {
    store.locations.push(sanitized);
  }
  saveStore(store);

  return NextResponse.json({
    ok: true,
    location: {
      ...sanitized,
      resolvedReviewUrl: resolveGoogleMapsUrl(sanitized),
    },
  });
}

export async function POST(request: NextRequest) {
  const store = ensureStore();
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    city?: string;
    neighborhood?: string;
    tagline?: string;
    address?: string;
  };
  const { name, city = '', neighborhood = '', tagline = '', address = '' } = body;

  if (!name || !String(name).trim()) {
    return NextResponse.json({ error: 'Business or branch name is required.' }, { status: 400 });
  }

  const baseSlug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `${baseSlug || 'location'}-${Date.now().toString(36).slice(-4)}`;
  const template = store.locations[0];

  const newLoc: GymLocationConfig = {
    id,
    name: String(name).trim(),
    tagline: String(tagline).trim() || 'Strength • Conditioning • Community',
    address: String(address).trim(),
    city: String(city).trim(),
    neighborhood: String(neighborhood).trim(),
    phone: template?.phone || '+91 9977437487',
    timings: template?.timings || 'Morning: 5:30 AM – 11:00 AM | Evening: 5:00 PM – 10:00 PM (Mon–Sat)',
    googlePlaceId: '',
    googleReviewUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      [name, neighborhood, city].filter(Boolean).join(' ')
    )}`,
    seoKeywords: [String(name).trim(), city, ...(template?.seoKeywords?.slice(1) || [])].filter(Boolean),
    categories: JSON.parse(JSON.stringify(template?.categories || [])),
  };

  store.locations.push(newLoc);
  store.activeLocationId = id;
  saveStore(store);

  return NextResponse.json({
    ok: true,
    location: {
      ...newLoc,
      resolvedReviewUrl: resolveGoogleMapsUrl(newLoc),
    },
  });
}
