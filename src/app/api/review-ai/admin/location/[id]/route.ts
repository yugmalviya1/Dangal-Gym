import { NextRequest, NextResponse } from 'next/server';
import { ensureStore, saveStore } from '@/lib/review-ai/store';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const store = ensureStore();
  const { id } = await context.params;

  if (store.locations.length <= 1) {
    return NextResponse.json({ error: 'At least one location must remain.' }, { status: 400 });
  }

  const filtered = store.locations.filter((l) => l.id !== id);
  if (filtered.length === store.locations.length) {
    return NextResponse.json({ error: 'Location not found.' }, { status: 404 });
  }

  store.locations = filtered;
  if (store.activeLocationId === id) {
    store.activeLocationId = filtered[0].id;
  }
  saveStore(store);

  return NextResponse.json({ ok: true, activeLocationId: store.activeLocationId });
}
