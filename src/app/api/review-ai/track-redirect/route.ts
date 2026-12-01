import { NextResponse } from 'next/server';
import { ensureStore, saveStore } from '@/lib/review-ai/store';

export async function POST() {
  const store = ensureStore();
  store.analytics.totalRedirects += 1;
  saveStore(store);
  return NextResponse.json({ ok: true, totalRedirects: store.analytics.totalRedirects });
}
