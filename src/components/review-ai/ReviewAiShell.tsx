'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { QrCode, ArrowLeft, Home } from 'lucide-react';
import { ReviewFlow, type ReviewFlowConfig } from './ReviewFlow';
import { AdminStudio } from './AdminStudio';

export function ReviewAiShell({ initialMode = 'review' }: { initialMode?: 'review' | 'admin' }) {
  const [mode, setMode] = useState<'review' | 'admin'>(initialMode);
  const [locId, setLocId] = useState('');
  const [config, setConfig] = useState<ReviewFlowConfig | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramLoc = params.get('loc') || '';
    if (paramLoc) setLocId(paramLoc);
    if (params.get('view') === 'admin') setMode('admin');
  }, []);

  const loadConfig = useCallback(
    async (overrideLoc?: string) => {
      try {
        const targetLoc = overrideLoc ?? locId;
        const query = targetLoc ? `?loc=${encodeURIComponent(targetLoc)}` : '';
        const res = await fetch(`/api/review-ai/config${query}`);
        if (!res.ok) throw new Error('Failed to load review assistant configuration');
        const data = (await res.json()) as ReviewFlowConfig;
        setConfig(data);
        setError('');
      } catch (err) {
        setError((err as Error).message || 'Unable to connect to server');
      }
    },
    [locId]
  );

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSwitchLocation = (newId: string) => {
    setLocId(newId);
    const url = new URL(window.location.href);
    url.searchParams.set('loc', newId);
    window.history.replaceState({}, '', url.toString());
    loadConfig(newId);
  };

  const toggleMode = (nextMode: 'review' | 'admin') => {
    setMode(nextMode);
    const url = new URL(window.location.href);
    if (nextMode === 'admin') {
      url.searchParams.set('view', 'admin');
    } else {
      url.searchParams.delete('view');
    }
    window.history.replaceState({}, '', url.toString());
  };

  return (
    <div className="min-h-screen bg-brand-dark text-white flex flex-col">
      {/* Subtle Top Ambient Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-brand-red/10 via-red-900/5 to-transparent" />

      {/* Top Navigation */}
      <header className="no-print relative z-10 border-b border-white/10 bg-black/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 hover:scale-105 transition-transform"
              aria-label="Dangal Gym Home"
            >
              <img
                src="/dangal.png"
                alt="Dangal"
                className="h-5 w-auto object-contain"
              />
              <img
                src="/dgym.png"
                alt="Gym"
                className="h-5 w-auto object-contain"
              />
            </Link>
            <span className="hidden sm:inline-block rounded-full border border-white/10 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              AI Review Assistant
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Main Site</span>
            </Link>

            {mode === 'admin' ? (
              <button
                type="button"
                onClick={() => toggleMode('review')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Scan View
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toggleMode('admin')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-brand-red/50 hover:text-white"
              >
                <QrCode className="h-3.5 w-3.5 text-brand-red" />
                QR Studio
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {error ? (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-center text-sm text-red-300">
            {error}
          </div>
        ) : !config ? (
          <div className="py-16 text-center text-sm text-zinc-400">Loading review experience...</div>
        ) : mode === 'admin' ? (
          <AdminStudio onConfigUpdated={() => loadConfig()} />
        ) : (
          <ReviewFlow
            key={config.location.id}
            config={config}
            onSwitchLocation={handleSwitchLocation}
          />
        )}
      </main>

      <footer className="no-print relative z-10 border-t border-white/5 py-5 text-center text-[11px] text-zinc-500">
        <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-3 px-4">
          <span>Dangal Gym Awadhpuri Bhopal &bull; 2 B, near SBI Bank, Samanvay Nagar</span>
          <span>&bull;</span>
          <Link href="/reviews" className="text-zinc-400 hover:text-white underline">
            Member Reviews
          </Link>
        </div>
      </footer>
    </div>
  );
}
