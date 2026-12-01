import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GMB_DATA } from '@/components/StructuredData';
import type { GymLocationConfig, ReviewStore } from './types';

const PRIMARY_DATA_DIR = path.join(process.cwd(), 'data');
const PRIMARY_STORE_PATH = path.join(PRIMARY_DATA_DIR, 'review-ai-store.json');
const TMP_STORE_PATH = path.join(os.tmpdir(), 'dangal-review-ai-store.json');

export const DEFAULT_STORE: ReviewStore = {
  activeLocationId: 'dangal-awadhpuri',
  geminiApiKey: '',
  geminiModel: 'gemini-3.8-flash',
  locations: [
    {
      id: 'dangal-awadhpuri',
      name: GMB_DATA.name,
      legalName: GMB_DATA.alternateName,
      tagline: '3 Floors • 3500 Sq.Ft • Strength • Cardio • Zumba & Yoga',
      address: `${GMB_DATA.streetAddress}, ${GMB_DATA.addressLocality}, ${GMB_DATA.addressRegion} ${GMB_DATA.postalCode}`,
      neighborhood: 'Samanvay Nagar, Awadhpuri',
      city: GMB_DATA.addressLocality,
      phone: '+91 9977437487',
      timings: 'Morning: 5:30 AM – 11:00 AM | Evening: 5:00 PM – 10:00 PM (Mon–Sat)',
      googlePlaceId: '',
      googleReviewUrl: GMB_DATA.googleReviewUrl,
      seoKeywords: [
        'best gym in awadhpuri',
        'gym in awadhpuri',
        'gym in awadhpuri bhopal',
        'Dangal Gym Awadhpuri Bhopal',
        'gym near SBI Bank Awadhpuri',
        'gym in Samanvay Nagar',
        'fitness centre in Awadhpuri',
        'strength training',
        'personal trainers in Bhopal',
        'Zumba and yoga classes Awadhpuri',
        'weight loss transformation',
        'women safe gym Awadhpuri',
      ],
      categories: [
        {
          id: 'equipment',
          label: '3-Floor Strength & Heavy Iron',
          icon: 'dumbbell',
          seoTerms: ['3-floor gym in Awadhpuri', 'Olympic strength equipment', 'free weights and squat racks'],
        },
        {
          id: 'trainers',
          label: 'Certified Trainers & Coaching',
          icon: 'award',
          seoTerms: ['certified personal trainers', 'form coaching', 'workout guidance in Bhopal'],
        },
        {
          id: 'cleanliness',
          label: '100% AC & Clean Hygiene',
          icon: 'sparkles',
          seoTerms: ['clean gym in Awadhpuri', 'air conditioned gym', 'hygienic workout space'],
        },
        {
          id: 'vibe',
          label: 'Women-Safe & Family Vibe',
          icon: 'shield',
          seoTerms: ['women safe gym in Awadhpuri', 'family fitness club', 'supportive gym atmosphere'],
        },
        {
          id: 'cardio',
          label: 'Cardio, Zumba & Yoga Studio',
          icon: 'heart',
          seoTerms: ['Zumba classes Awadhpuri', 'cardio and yoga studio', 'aerobics workout'],
        },
        {
          id: 'results',
          label: 'Fat Loss & Transformation',
          icon: 'trending',
          seoTerms: ['weight loss transformation', 'muscle building in Awadhpuri', 'diet counseling'],
        },
        {
          id: 'value',
          label: 'Value & Flexible Timings',
          icon: 'flame',
          seoTerms: ['best gym in Awadhpuri', 'morning 5:30 AM gym batch', 'affordable gym membership'],
        },
        {
          id: 'beginners',
          label: 'Beginner Friendly Support',
          icon: 'smile',
          seoTerms: ['beginner friendly gym', 'near SBI Bank Samanvay Nagar', 'welcoming trainers'],
        },
      ],
    },
  ],
  analytics: {
    totalGenerated: 0,
    totalRedirects: 0,
    geminiCount: 0,
    builtinCount: 0,
    categoryCounts: {},
    recentFeedback: [],
  },
};

let memoryStore: ReviewStore | null = null;

function cloneDefaults(): ReviewStore {
  return JSON.parse(JSON.stringify(DEFAULT_STORE));
}

function applyEnvOverrides(store: ReviewStore): ReviewStore {
  const envPlaceId = (process.env.GOOGLE_PLACE_ID || process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID || '').trim();
  const envReviewUrl = (process.env.GOOGLE_REVIEW_URL || process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL || '').trim();

  if (store.locations[0]) {
    if (!store.locations[0].googlePlaceId && envPlaceId) {
      store.locations[0].googlePlaceId = envPlaceId;
    }
    if (envReviewUrl) {
      store.locations[0].googleReviewUrl = envReviewUrl;
    }
  }
  return store;
}

function readJsonIfExists(filePath: string): ReviewStore | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ReviewStore>;
    const defaults = cloneDefaults();
    return applyEnvOverrides({
      ...defaults,
      ...parsed,
      locations: Array.isArray(parsed.locations) && parsed.locations.length ? parsed.locations : defaults.locations,
      analytics: {
        ...defaults.analytics,
        ...(parsed.analytics || {}),
      },
    });
  } catch {
    return null;
  }
}

export function ensureStore(): ReviewStore {
  if (memoryStore) {
    return memoryStore;
  }

  const loaded = readJsonIfExists(PRIMARY_STORE_PATH) || readJsonIfExists(TMP_STORE_PATH);
  if (loaded) {
    memoryStore = loaded;
    return memoryStore;
  }

  const initial = applyEnvOverrides(cloneDefaults());
  memoryStore = initial;
  saveStore(initial);
  return initial;
}

export function saveStore(store: ReviewStore): ReviewStore {
  memoryStore = store;
  const serialized = JSON.stringify(store, null, 2);

  try {
    if (!fs.existsSync(PRIMARY_DATA_DIR)) {
      fs.mkdirSync(PRIMARY_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(PRIMARY_STORE_PATH, serialized, 'utf-8');
    return store;
  } catch {
    // Vercel serverless filesystem is read-only outside /tmp
  }

  try {
    fs.writeFileSync(TMP_STORE_PATH, serialized, 'utf-8');
  } catch {
    // Keep in-memory store if even /tmp fails
  }
  return store;
}

export function resolveGoogleMapsUrl(location?: Partial<GymLocationConfig>): string {
  if (!location) return GMB_DATA.googleMapsUrl;
  const placeId = (location.googlePlaceId || '').trim();
  if (placeId) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
  }
  const customUrl = (location.googleReviewUrl || '').trim();
  if (customUrl) {
    return customUrl;
  }
  const query = [location.name, location.neighborhood, location.city].filter(Boolean).join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || GMB_DATA.name)}`;
}

export function getLocation(store: ReviewStore, locationId?: string | null): GymLocationConfig {
  const targetId = locationId || store.activeLocationId;
  return (
    store.locations.find((loc) => loc.id === targetId) ||
    store.locations[0] ||
    DEFAULT_STORE.locations[0]
  );
}
