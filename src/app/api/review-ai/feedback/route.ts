import { NextRequest, NextResponse } from 'next/server';
import { ensureStore, saveStore } from '@/lib/review-ai/store';

export async function POST(request: NextRequest) {
  const store = ensureStore();
  const body = (await request.json().catch(() => ({}))) as {
    locationId?: string;
    rating?: number;
    message?: string;
  };
  const { locationId, rating, message } = body;

  if (!message || !String(message).trim()) {
    return NextResponse.json({ error: 'Feedback message is required.' }, { status: 400 });
  }

  const entry = {
    id: `fb-${Date.now()}`,
    locationId: locationId || store.activeLocationId,
    rating: Number(rating) || 3,
    message: String(message).trim().slice(0, 600),
    createdAt: new Date().toISOString(),
  };

  store.analytics.recentFeedback = [entry, ...(store.analytics.recentFeedback || [])].slice(0, 20);
  saveStore(store);
  return NextResponse.json({ ok: true });
}
