'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  MapPin,
  Plus,
  Printer,
  QrCode,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { GymLocationConfig, ReviewAnalytics } from '@/lib/review-ai/types';

interface AdminStateResponse {
  activeLocationId: string;
  geminiModel: string;
  hasStoredGeminiKey: boolean;
  hasEnvGeminiKey: boolean;
  maskedGeminiKey: string;
  locations: Array<GymLocationConfig & { resolvedReviewUrl?: string }>;
  analytics: ReviewAnalytics;
}

export function AdminStudio({ onConfigUpdated }: { onConfigUpdated?: () => void }) {
  const [adminState, setAdminState] = useState<AdminStateResponse | null>(null);
  const [selectedLocId, setSelectedLocId] = useState('');
  const [draftLoc, setDraftLoc] = useState<GymLocationConfig | null>(null);
  const [tab, setTab] = useState<'qr' | 'seo' | 'ai'>('qr');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // QR state
  const [customBaseUrl, setCustomBaseUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://dangalgym.xyz'
  );
  const [qrPngUrl, setQrPngUrl] = useState('');
  const [qrSvgText, setQrSvgText] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // New location / keyword / category inputs
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCity, setNewBranchCity] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatTerms, setNewCatTerms] = useState('');

  // Gemini key input
  const [geminiKeyInput, setGeminiKeyInput] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-3.8-flash');

  const fetchAdminState = async (preferLocId?: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/review-ai/admin/state');
      const data = (await res.json()) as AdminStateResponse;
      setAdminState(data);
      setGeminiModel(data.geminiModel || 'gemini-3.8-flash');

      const locId = preferLocId || selectedLocId || data.activeLocationId || data.locations[0]?.id;
      const found = data.locations.find((l) => l.id === locId) || data.locations[0];
      if (found) {
        setSelectedLocId(found.id);
        setDraftLoc(JSON.parse(JSON.stringify(found)));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const qrTargetUrl = draftLoc
    ? adminState && adminState.locations.length > 1
      ? `${customBaseUrl.replace(/\/+$/, '')}/review-ai?loc=${encodeURIComponent(draftLoc.id)}`
      : `${customBaseUrl.replace(/\/+$/, '')}/review-ai`
    : '';

  useEffect(() => {
    if (!qrTargetUrl) return;
    QRCode.toDataURL(qrTargetUrl, {
      width: 560,
      margin: 2,
      color: { dark: '#090B0F', light: '#FFFFFF' },
    }).then(setQrPngUrl);

    QRCode.toString(qrTargetUrl, {
      type: 'svg',
      margin: 2,
      color: { dark: '#090B0F', light: '#FFFFFF' },
    }).then(setQrSvgText);
  }, [qrTargetUrl]);

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3200);
  };

  const handleSelectLocation = (id: string) => {
    setSelectedLocId(id);
    const found = adminState?.locations?.find((l) => l.id === id);
    if (found) {
      setDraftLoc(JSON.parse(JSON.stringify(found)));
    }
  };

  const handleSaveLocation = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!draftLoc) return;
    setSaving(true);
    try {
      const res = await fetch('/api/review-ai/admin/location', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draftLoc),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      flashStatus('Business & SEO settings saved!');
      await fetchAdminState(draftLoc.id);
      onConfigUpdated?.();
    } catch (err) {
      flashStatus((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/review-ai/admin/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBranchName.trim(),
          city: newBranchCity.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.location) {
        setNewBranchName('');
        setNewBranchCity('');
        flashStatus(`Added "${data.location.name}"`);
        await fetchAdminState(data.location.id);
        onConfigUpdated?.();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    const res = await fetch(`/api/review-ai/admin/location/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      flashStatus('Location removed');
      await fetchAdminState();
      onConfigUpdated?.();
    }
  };

  const handleSaveAiSettings = async (clearKey = false) => {
    setSaving(true);
    try {
      const res = await fetch('/api/review-ai/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activeLocationId: selectedLocId,
          geminiApiKey: clearKey ? '' : geminiKeyInput,
          clearGeminiKey: clearKey,
          geminiModel,
        }),
      });
      if (res.ok) {
        setGeminiKeyInput('');
        flashStatus(clearKey ? 'Gemini key cleared — using Built-in SEO Engine' : 'AI settings updated!');
        await fetchAdminState(selectedLocId);
        onConfigUpdated?.();
      }
    } finally {
      setSaving(false);
    }
  };

  const downloadPng = () => {
    if (!qrPngUrl || !draftLoc) return;
    const link = document.createElement('a');
    link.href = qrPngUrl;
    link.download = `${draftLoc.id}-review-qr.png`;
    link.click();
  };

  const downloadSvg = () => {
    if (!qrSvgText || !draftLoc) return;
    const blob = new Blob([qrSvgText], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${draftLoc.id}-review-qr.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const addKeyword = () => {
    const clean = newKeyword.trim();
    if (!clean || !draftLoc) return;
    if (!draftLoc.seoKeywords.includes(clean)) {
      setDraftLoc({ ...draftLoc, seoKeywords: [...draftLoc.seoKeywords, clean] });
    }
    setNewKeyword('');
  };

  const removeKeyword = (kw: string) => {
    if (!draftLoc) return;
    setDraftLoc({
      ...draftLoc,
      seoKeywords: draftLoc.seoKeywords.filter((k) => k !== kw),
    });
  };

  const addCategory = () => {
    const label = newCatLabel.trim();
    if (!label || !draftLoc) return;
    const terms = newCatTerms
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
    setDraftLoc({
      ...draftLoc,
      categories: [
        ...(draftLoc.categories || []),
        {
          id: `${id}-${Date.now().toString(36).slice(-3)}`,
          label,
          icon: 'sparkles',
          seoTerms: terms.length ? terms : [label.toLowerCase()],
        },
      ],
    });
    setNewCatLabel('');
    setNewCatTerms('');
  };

  const removeCategory = (catId: string) => {
    if (!draftLoc) return;
    setDraftLoc({
      ...draftLoc,
      categories: draftLoc.categories.filter((c) => c.id !== catId),
    });
  };

  if (loading || !adminState || !draftLoc) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-zinc-400">
        Loading QR Studio &amp; SEO Settings...
      </div>
    );
  }

  const totalGen = adminState.analytics.totalGenerated || 0;
  const totalRedir = adminState.analytics.totalRedirects || 0;
  const conversionRate = totalGen > 0 ? Math.round((totalRedir / totalGen) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-4 sm:pt-8">
      {/* Top Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-zinc-900/80 p-5">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            QR Studio &amp; Local SEO Control
          </h1>
          <p className="text-xs text-zinc-400">
            Print QR standees for your gym floor, configure your Google Place ID, and tune Local SEO keywords.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedLocId}
            onChange={(e) => handleSelectLocation(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-brand-red"
          >
            {adminState.locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} {loc.city ? `(${loc.city})` : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleSaveAiSettings(false)}
            className="rounded-xl border border-brand-red/40 bg-brand-red/10 px-3 py-2 text-xs font-semibold text-brand-red hover:bg-brand-red/20"
            title="Set selected location as default"
          >
            {adminState.activeLocationId === selectedLocId ? 'Default Branch ✓' : 'Set as Default'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="no-print mt-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="no-print mt-4 flex flex-wrap gap-2">
        {[
          { id: 'qr' as const, label: 'QR Code & Print Standee', icon: QrCode },
          { id: 'seo' as const, label: 'Google Maps & SEO Setup', icon: Search },
          { id: 'ai' as const, label: 'AI Engine & Analytics', icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'border-brand-red bg-brand-red text-white'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: QR CODE & STANDEE */}
      {tab === 'qr' && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="no-print space-y-4 rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
            <h2 className="font-display text-lg font-bold text-white">QR Destination URL</h2>
            <p className="text-xs text-zinc-400">
              Set your live website domain below before downloading or printing your gym standee.
            </p>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-300">Public Website Base URL</label>
                <button
                  type="button"
                  onClick={() => setCustomBaseUrl('https://dangalgym.xyz')}
                  className="text-[11px] font-semibold text-brand-red hover:underline"
                >
                  Use https://dangalgym.xyz
                </button>
              </div>
              <input
                type="url"
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                placeholder="https://dangalgym.xyz"
                className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-brand-red"
              />
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Encoded QR Link
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <code className="truncate text-xs text-brand-red">{qrTargetUrl}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(qrTargetUrl);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 1800);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-red px-3 py-2.5 text-xs font-bold text-white hover:bg-red-700"
              >
                <Download className="h-4 w-4" />
                PNG
              </button>
              <button
                type="button"
                onClick={downloadSvg}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-xs font-bold text-zinc-100 hover:bg-zinc-700"
              >
                <Download className="h-4 w-4" />
                SVG
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
              >
                <Printer className="h-4 w-4" />
                Print Standee
              </button>
            </div>
          </div>

          {/* Printable Table Tent / Wall Poster Preview */}
          <div className="print-only-card flex flex-col items-center rounded-3xl border border-zinc-700 bg-white p-8 text-center text-zinc-900 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-red-700">
              <Sparkles className="h-3.5 w-3.5" />
              15-Second AI Review
            </div>
            <h3 className="mt-3 font-display text-2xl font-black uppercase tracking-tight text-zinc-950 sm:text-3xl">
              {draftLoc.name}
            </h3>
            {draftLoc.address && (
              <p className="mt-1 max-w-xs text-[11px] font-medium text-zinc-500">
                {draftLoc.address}
              </p>
            )}
            <p className="mt-2 text-sm font-semibold text-zinc-700">
              Loved your workout today? Scan to drop a quick Google review!
            </p>

            {qrPngUrl && (
              <div className="my-5 rounded-2xl border-4 border-zinc-900 bg-white p-3">
                <img src={qrPngUrl} alt={`QR Code for ${draftLoc.name}`} className="h-52 w-52" />
              </div>
            )}

            <div className="grid w-full max-w-xs grid-cols-3 gap-2 text-[11px] font-semibold text-zinc-700">
              <div className="rounded-xl bg-zinc-100 p-2">1. Scan QR</div>
              <div className="rounded-xl bg-zinc-100 p-2">2. Generate AI</div>
              <div className="rounded-xl bg-zinc-100 p-2">3. Paste on Google</div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GOOGLE MAPS & LOCAL SEO SETUP */}
      {tab === 'seo' && (
        <div className="mt-5 space-y-5">
          <form
            onSubmit={handleSaveLocation}
            className="space-y-5 rounded-3xl border border-white/10 bg-zinc-900/70 p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Business Profile &amp; Google Maps Redirect
              </h2>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-zinc-300">Business Name</label>
                <input
                  type="text"
                  value={draftLoc.name}
                  onChange={(e) => setDraftLoc({ ...draftLoc, name: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300">Tagline</label>
                <input
                  type="text"
                  value={draftLoc.tagline}
                  onChange={(e) => setDraftLoc({ ...draftLoc, tagline: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-300">Full Address</label>
                <input
                  type="text"
                  value={draftLoc.address || ''}
                  onChange={(e) => setDraftLoc({ ...draftLoc, address: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300">Neighborhood / Area</label>
                <input
                  type="text"
                  value={draftLoc.neighborhood}
                  onChange={(e) => setDraftLoc({ ...draftLoc, neighborhood: e.target.value })}
                  placeholder="e.g., Samanvay Nagar, Awadhpuri"
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300">City</label>
                <input
                  type="text"
                  value={draftLoc.city}
                  onChange={(e) => setDraftLoc({ ...draftLoc, city: e.target.value })}
                  placeholder="e.g., Bhopal"
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300">Phone</label>
                <input
                  type="text"
                  value={draftLoc.phone || ''}
                  onChange={(e) => setDraftLoc({ ...draftLoc, phone: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300">Timings</label>
                <input
                  type="text"
                  value={draftLoc.timings || ''}
                  onChange={(e) => setDraftLoc({ ...draftLoc, timings: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
            </div>

            {/* Google Maps Place ID / URL */}
            <div className="space-y-3 rounded-2xl border border-brand-red/30 bg-brand-red/5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <MapPin className="h-4 w-4 text-brand-red" />
                Google Maps Review Destination
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-zinc-300">
                    Google Place ID (Recommended)
                  </label>
                  <input
                    type="text"
                    value={draftLoc.googlePlaceId || ''}
                    onChange={(e) => setDraftLoc({ ...draftLoc, googlePlaceId: e.target.value })}
                    placeholder="e.g., ChIJN1t_tDeuEmsRUsoyG83frY4"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                  />
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Opens the Google Maps star-rating popup directly. Tip: set <code>GOOGLE_PLACE_ID</code> in Vercel env vars to make it permanent across deploys.
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-300">
                    OR Direct Google Review Link (g.page)
                  </label>
                  <input
                    type="url"
                    value={draftLoc.googleReviewUrl || ''}
                    onChange={(e) => setDraftLoc({ ...draftLoc, googleReviewUrl: e.target.value })}
                    placeholder="https://g.page/r/YOUR_ID/review"
                    className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                  />
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Used if Place ID is blank. Copy from Google Business Profile &rarr; &ldquo;Ask for reviews&rdquo; (or set <code>GOOGLE_REVIEW_URL</code> in Vercel).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="truncate text-zinc-400">
                  Active redirect:{' '}
                  <span className="text-emerald-300">
                    {draftLoc.googlePlaceId?.trim()
                      ? `https://search.google.com/local/writereview?placeid=${draftLoc.googlePlaceId.trim()}`
                      : draftLoc.googleReviewUrl}
                  </span>
                </span>
                <a
                  href={
                    draftLoc.googlePlaceId?.trim()
                      ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(
                          draftLoc.googlePlaceId.trim()
                        )}`
                      : draftLoc.googleReviewUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-brand-red underline"
                >
                  Test Link <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* SEO Keywords */}
            <div>
              <label className="text-xs font-semibold text-zinc-300">
                Target Local SEO Keywords (woven naturally into AI reviews)
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(draftLoc.seoKeywords || []).map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-200"
                  >
                    {kw}
                    <button
                      type="button"
                      onClick={() => removeKeyword(kw)}
                      className="text-zinc-400 hover:text-red-400"
                      aria-label={`Remove ${kw}`}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addKeyword();
                    }
                  }}
                  placeholder="Add keyword (e.g., gym in awadhpuri)"
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white outline-none focus:border-brand-red"
                />
                <button
                  type="button"
                  onClick={addKeyword}
                  className="inline-flex items-center gap-1 rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </div>

            {/* Categories Manager */}
            <div className="border-t border-zinc-800 pt-4">
              <label className="text-xs font-semibold text-zinc-300">
                Review Highlight Categories
              </label>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {(draftLoc.categories || []).map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-zinc-100">{cat.label}</div>
                      <div className="truncate text-[11px] text-zinc-500">
                        SEO: {(cat.seoTerms || []).join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCategory(cat.id)}
                      className="text-zinc-500 hover:text-red-400"
                      aria-label={`Remove ${cat.label}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  type="text"
                  value={newCatLabel}
                  onChange={(e) => setNewCatLabel(e.target.value)}
                  placeholder="New category (e.g., Diet Counseling)"
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-brand-red"
                />
                <input
                  type="text"
                  value={newCatTerms}
                  onChange={(e) => setNewCatTerms(e.target.value)}
                  placeholder="SEO terms (comma separated)"
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-brand-red"
                />
                <button
                  type="button"
                  onClick={addCategory}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </form>

          {/* Add another branch / business */}
          <form
            onSubmit={handleCreateBranch}
            className="flex flex-wrap items-end justify-between gap-3 rounded-3xl border border-white/10 bg-zinc-900/70 p-5"
          >
            <div className="flex-1 space-y-1">
              <h3 className="font-display text-base font-bold text-white">
                Add Another Branch or Business
              </h3>
              <p className="text-xs text-zinc-400">
                Each branch gets its own QR link, Place ID, and Local SEO keywords.
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="Branch / Business Name"
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-brand-red"
                />
                <input
                  type="text"
                  value={newBranchCity}
                  onChange={(e) => setNewBranchCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-brand-red"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-white"
              >
                <Plus className="h-4 w-4" />
                Add Location
              </button>
              {adminState.locations.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteLocation(draftLoc.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Current
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: AI ENGINE & ANALYTICS */}
      {tab === 'ai' && (
        <div className="mt-5 space-y-5">
          {/* KPI Grid */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
              <div className="text-xs font-semibold text-zinc-400">AI Reviews Generated</div>
              <div className="mt-1 font-display text-3xl font-extrabold text-white">{totalGen}</div>
              <div className="mt-1 text-[11px] text-zinc-500">
                Gemini: {adminState.analytics.geminiCount} &bull; Built-in SEO: {adminState.analytics.builtinCount}
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
              <div className="text-xs font-semibold text-zinc-400">Google Reviews Redirects</div>
              <div className="mt-1 font-display text-3xl font-extrabold text-emerald-400">
                {totalRedir}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">Clicks on Copy &amp; Open Google Reviews</div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
              <div className="text-xs font-semibold text-zinc-400">Redirect Conversion</div>
              <div className="mt-1 font-display text-3xl font-extrabold text-brand-red">
                {conversionRate}%
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">Generated &rarr; Google Reviews</div>
            </div>
          </div>

          {/* Hybrid AI Settings */}
          <div className="space-y-4 rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-brand-red" />
                <h2 className="font-display text-lg font-bold text-white">
                  Hybrid AI Engine (Gemini + Built-in Local SEO)
                </h2>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  adminState.hasStoredGeminiKey || adminState.hasEnvGeminiKey
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-brand-red/15 text-brand-red'
                }`}
              >
                {adminState.hasStoredGeminiKey || adminState.hasEnvGeminiKey
                  ? `Gemini Active (${adminState.maskedGeminiKey})`
                  : 'Built-in Local SEO Engine Active'}
              </span>
            </div>

            <p className="text-xs text-zinc-400">
              Your site already works zero-cost using the Built-in Local SEO Engine tailored to Dangal Gym Awadhpuri Bhopal. Set <code>GEMINI_API_KEY</code> in Vercel environment variables (or paste it below for local server use) to enable live Gemini phrasing with automatic fallback.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-zinc-300">
                  Gemini API Key
                </label>
                <input
                  type="password"
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  placeholder={
                    adminState.hasStoredGeminiKey
                      ? 'Enter new key to replace saved key'
                      : 'AIzaSy...'
                  }
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300">Gemini Model</label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-red"
                >
                  <option value="gemini-3.8-flash">gemini-3.8-flash (Latest &amp; Recommended)</option>
                  <option value="gemini-flash-latest">gemini-flash-latest</option>
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
                  <option value="gemini-3.7-flash">gemini-3.7-flash</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSaveAiSettings(false)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                <Save className="h-4 w-4" />
                Save AI Settings
              </button>
              {adminState.hasStoredGeminiKey && (
                <button
                  type="button"
                  onClick={() => handleSaveAiSettings(true)}
                  disabled={saving}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
                >
                  Clear Saved Key
                </button>
              )}
            </div>
          </div>

          {/* Category Popularity + Private Feedback */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
              <h3 className="font-display text-base font-bold text-white">Most Picked Categories</h3>
              <div className="mt-3 space-y-2.5">
                {(draftLoc.categories || []).map((cat) => {
                  const count = adminState.analytics.categoryCounts?.[cat.id] || 0;
                  const max = Math.max(
                    1,
                    ...Object.values(adminState.analytics.categoryCounts || { a: 1 })
                  );
                  const pct = Math.round((count / max) * 100);
                  return (
                    <div key={cat.id}>
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-300">{cat.label}</span>
                        <span className="font-semibold text-zinc-400">{count}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-brand-red transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
              <h3 className="font-display text-base font-bold text-white">
                Private Manager Feedback Inbox
              </h3>
              {(adminState.analytics.recentFeedback || []).length === 0 ? (
                <p className="mt-3 text-xs text-zinc-500">
                  No direct internal feedback yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {adminState.analytics.recentFeedback.map((fb) => (
                    <div
                      key={fb.id}
                      className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-zinc-400">
                        <span className="font-semibold text-yellow-400">{fb.rating}/5 Stars</span>
                        <span>{new Date(fb.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-1 text-zinc-200">{fb.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
