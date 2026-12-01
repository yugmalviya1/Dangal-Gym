'use client';

import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Star,
  MapPin,
  Clock,
  Wand2,
  MessageSquareHeart,
  ChevronRight,
} from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import type { GymLocationConfig, ReviewTone } from '@/lib/review-ai/types';

export interface ReviewFlowConfig {
  location: GymLocationConfig;
  locationsSummary?: Array<{ id: string; name: string; city: string }>;
  googleMapsReviewUrl: string;
  needsPlaceSetup: boolean;
  aiMode?: string;
}

const TONES: Array<{ id: ReviewTone; label: string; desc: string }> = [
  { id: 'natural', label: 'Natural & Authentic', desc: 'Balanced 3-sentence review' },
  { id: 'punchy', label: 'Short & Punchy', desc: 'Quick 2-line shoutout' },
  { id: 'detailed', label: 'Detailed SEO', desc: 'Richer local highlights' },
];

function copyTextSync(text: string, fallbackTextarea?: HTMLTextAreaElement | null): boolean {
  // 1. iOS Safari & mobile WebView friendly span + Range copy (no keyboard popup)
  try {
    const span = document.createElement('span');
    span.textContent = text;
    span.style.position = 'fixed';
    span.style.top = '0';
    span.style.left = '0';
    span.style.opacity = '0.01';
    span.style.fontSize = '16px';
    span.style.whiteSpace = 'pre-wrap';
    span.style.userSelect = 'text';
    span.style.webkitUserSelect = 'text';
    document.body.appendChild(span);

    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(span);
    selection?.removeAllRanges();
    selection?.addRange(range);
    const ok = document.execCommand('copy');
    selection?.removeAllRanges();
    document.body.removeChild(span);
    if (ok) return true;
  } catch {
    // Fall through to textarea fallback
  }

  // 2. Temporary in-viewport textarea copy
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.top = '0';
    el.style.left = '0';
    el.style.width = '2em';
    el.style.height = '2em';
    el.style.padding = '0';
    el.style.border = 'none';
    el.style.outline = 'none';
    el.style.boxShadow = 'none';
    el.style.background = 'transparent';
    el.style.opacity = '0.01';
    el.style.fontSize = '16px';
    document.body.appendChild(el);
    el.focus({ preventScroll: true });
    el.select();
    el.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    if (ok) return true;
  } catch {
    // Fall through to visible textarea fallback
  }

  // 3. Visible review textarea selection fallback
  try {
    if (fallbackTextarea) {
      fallbackTextarea.focus({ preventScroll: true });
      fallbackTextarea.select();
      fallbackTextarea.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      fallbackTextarea.blur();
      if (ok) return true;
    }
  } catch {
    // Ignore
  }

  return false;
}

async function copyTextReliable(
  text: string,
  fallbackTextarea?: HTMLTextAreaElement | null
): Promise<boolean> {
  // Run synchronous execCommand copy first while the user tap gesture is active
  const syncOk = copyTextSync(text, fallbackTextarea);

  let asyncOk = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      asyncOk = true;
    }
  } catch {
    // Clipboard API may be blocked in QR scanner in-app WebViews
  }

  return syncOk || asyncOk;
}

export function ReviewFlow({
  config,
  onSwitchLocation,
}: {
  config: ReviewFlowConfig;
  onSwitchLocation: (id: string) => void;
}) {
  const { location, locationsSummary = [], googleMapsReviewUrl } = config;

  const [rating, setRating] = useState(5);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    (location.categories || []).slice(0, 2).map((c) => c.id)
  );
  const [tone, setTone] = useState<ReviewTone>('natural');
  const [highlight, setHighlight] = useState('');
  const [generatedReview, setGeneratedReview] = useState('');
  const [seoKeywordsUsed, setSeoKeywordsUsed] = useState<string[]>([]);
  const [providerUsed, setProviderUsed] = useState('');
  const [targetMapsUrl, setTargetMapsUrl] = useState(googleMapsReviewUrl);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedState, setCopiedState] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [justCopyOnly, setJustCopyOnly] = useState(false);
  const reviewTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Optional direct feedback state (does NOT block Google Maps)
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const toggleCategory = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    setErrorMsg('');
    setCopiedState(false);
    setCopyFailed(false);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/review-ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: location.id,
          categories: selectedIds,
          tone,
          highlight,
          rating,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate review');
      setGeneratedReview(data.review);
      setSeoKeywordsUsed(data.seoKeywordsUsed || []);
      setProviderUsed(data.provider || 'builtin-seo');
      setTargetMapsUrl(data.googleMapsReviewUrl || googleMapsReviewUrl);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Something went wrong. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyOnly = async () => {
    const text = generatedReview.trim();
    if (!text) return;
    const ok = await copyTextReliable(text, reviewTextareaRef.current);
    if (ok) {
      setCopyFailed(false);
      setCopiedState(true);
      setJustCopyOnly(true);
      setTimeout(() => setJustCopyOnly(false), 2500);
    } else {
      setCopyFailed(true);
      reviewTextareaRef.current?.focus();
      reviewTextareaRef.current?.select();
      reviewTextareaRef.current?.setSelectionRange(0, text.length);
    }
  };

  const handleCopyAndOpenMaps = async () => {
    const text = generatedReview.trim();
    if (!text) return;
    const ok = await copyTextReliable(text, reviewTextareaRef.current);

    if (!ok) {
      setCopyFailed(true);
      reviewTextareaRef.current?.focus();
      reviewTextareaRef.current?.select();
      reviewTextareaRef.current?.setSelectionRange(0, text.length);
      return;
    }

    setCopyFailed(false);
    setCopiedState(true);

    // Fire-and-forget redirect tracking
    fetch('/api/review-ai/track-redirect', { method: 'POST', keepalive: true }).catch(() => {});

    // Small pause ensures clipboard write commits cleanly before switching to Google Maps on mobile
    await new Promise((resolve) => setTimeout(resolve, 150));

    const dest = targetMapsUrl || googleMapsReviewUrl;
    const opened = window.open(dest, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.assign(dest);
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    try {
      const res = await fetch('/api/review-ai/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: location.id,
          rating,
          message: feedbackText,
        }),
      });
      if (res.ok) {
        setFeedbackSent(true);
        setFeedbackText('');
      }
    } catch {
      // Ignore network hiccup on optional feedback
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-4 sm:pt-8">
      {/* Location Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-950 to-red-950/30 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-red/40 bg-brand-red/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-red">
              <Sparkles className="h-3 w-3" />
              15-Second AI Review
            </div>
            <h1 className="mt-2 font-display text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              {location.name}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-zinc-400 sm:text-sm">{location.tagline}</p>

            {location.address && (
              <div className="mt-2.5 flex items-start gap-1.5 text-xs font-medium text-zinc-300">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-red" />
                <span>{location.address}</span>
              </div>
            )}

            {location.timings && (
              <div className="mt-1 flex items-start gap-1.5 text-[11px] text-zinc-400">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-red" />
                <span>{location.timings}</span>
              </div>
            )}
          </div>

          {locationsSummary.length > 1 && (
            <select
              aria-label="Select branch"
              value={location.id}
              onChange={(e) => onSwitchLocation(e.target.value)}
              className="rounded-xl border border-zinc-700 bg-zinc-950/90 px-2.5 py-1.5 text-xs font-medium text-zinc-200 outline-none focus:border-brand-red"
            >
              {locationsSummary.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Step 1: Rating */}
      <section className="mt-5 rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
            Step 1 • Experience
          </span>
          <span className="text-xs font-semibold text-zinc-400">{rating} / 5 Stars</span>
        </div>
        <h2 className="mt-1 font-display text-lg font-bold text-white">
          How was your workout today?
        </h2>
        <div className="mt-3 flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= rating;
            return (
              <button
                key={star}
                type="button"
                onClick={() => {
                  setRating(star);
                  if (star <= 3) setFeedbackOpen(true);
                }}
                aria-label={`${star} star${star > 1 ? 's' : ''}`}
                className={`flex h-12 flex-1 items-center justify-center rounded-2xl border transition-all active:scale-95 ${
                  active
                    ? 'border-yellow-400/60 bg-yellow-400/15 text-yellow-400 shadow-inner'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-600 hover:border-zinc-700 hover:text-zinc-400'
                }`}
              >
                <Star className={`h-6 w-6 ${active ? 'fill-yellow-400' : ''}`} />
              </button>
            );
          })}
        </div>

        {/* Optional private feedback helper when rating is lower, while keeping Google Maps accessible */}
        {rating <= 3 && (
          <div className="mt-3 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5">
            <button
              type="button"
              onClick={() => setFeedbackOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left text-xs font-semibold text-zinc-200"
            >
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareHeart className="h-4 w-4 text-brand-red" />
                Want to send direct feedback to the gym manager too?
              </span>
              <ChevronRight
                className={`h-4 w-4 text-zinc-400 transition-transform ${
                  feedbackOpen ? 'rotate-90' : ''
                }`}
              />
            </button>
            {feedbackOpen && (
              <form onSubmit={handleSendFeedback} className="mt-2.5 space-y-2">
                {feedbackSent ? (
                  <p className="text-xs font-medium text-emerald-400">
                    Thanks! Your note was sent to the management team. You can still generate &amp; post your Google review below anytime.
                  </p>
                ) : (
                  <>
                    <textarea
                      rows={2}
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Tell us what we can improve (equipment, AC, batch timing...)"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-brand-red"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-700"
                    >
                      Send Private Note
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        )}
      </section>

      {/* Step 2: Categories */}
      <section className="mt-4 rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
            Step 2 • Pick Highlights
          </span>
          <span className="text-xs text-zinc-400">{selectedIds.length} selected</span>
        </div>
        <h2 className="mt-1 font-display text-lg font-bold text-white">
          What stood out most?
        </h2>
        <p className="mt-0.5 text-xs text-zinc-400">
          Tap 1–4 highlights so AI writes a genuine review for you to paste on Google.
        </p>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {(location.categories || []).map((cat) => {
            const active = selectedIds.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategory(cat.id)}
                className={`group flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-[0.98] ${
                  active
                    ? 'border-brand-red/80 bg-brand-red/15 text-white shadow-[0_0_20px_-8px_rgba(255,51,51,0.55)]'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-brand-red text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <CategoryIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold leading-tight">{cat.label}</span>
                </div>
                <div
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? 'border-brand-red bg-brand-red text-white'
                      : 'border-zinc-700 bg-transparent'
                  }`}
                >
                  {active && <Check className="h-3 w-3 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Tone & Optional Detail */}
        <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
          <div>
            <label className="text-xs font-semibold text-zinc-300">Review Style</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTone(t.id)}
                  className={`rounded-xl border px-2.5 py-2 text-center transition-all ${
                    tone === t.id
                      ? 'border-brand-red/80 bg-brand-red/15 text-white'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div className="text-xs font-bold">{t.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="highlight-input" className="text-xs font-semibold text-zinc-300">
              Optional Shoutout (coach name, batch time, or specific win)
            </label>
            <input
              id="highlight-input"
              type="text"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              maxLength={120}
              placeholder="e.g., Great 5:30 AM morning batch and helpful form guidance"
              className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-brand-red"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {errorMsg}
          </p>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-red to-red-700 px-5 py-3.5 font-display text-base font-bold uppercase tracking-wide text-white shadow-[0_0_25px_rgba(255,51,51,0.35)] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin" />
              Crafting Your Review...
            </>
          ) : (
            <>
              <Wand2 className="h-5 w-5" />
              {generatedReview ? 'Regenerate Fresh AI Review' : 'Generate AI Review'}
            </>
          )}
        </button>
      </section>

      {/* Step 3: Generated Review + Copy & Google Maps Redirect */}
      {generatedReview && (
        <section className="mt-4 rounded-3xl border border-brand-red/40 bg-gradient-to-b from-zinc-900 to-zinc-950 p-5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
              Step 3 • Ready to Post
            </span>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                {providerUsed === 'gemini' ? 'Powered by Gemini AI' : 'Local SEO AI Engine'}
              </span>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700"
              >
                <RefreshCw className={`h-3 w-3 ${isGenerating ? 'animate-spin' : ''}`} />
                New Variation
              </button>
            </div>
          </div>

          <textarea
            ref={reviewTextareaRef}
            rows={5}
            value={generatedReview}
            onChange={(e) => setGeneratedReview(e.target.value)}
            aria-label="Generated review text"
            className="mt-3 w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm leading-relaxed text-zinc-100 outline-none focus:border-brand-red"
          />

          <p className="mt-2 text-[11px] text-zinc-400">
            Note: Google does not allow websites to auto-fill the review box. Tap below to copy your text, then tap <strong>Paste</strong> inside Google Reviews.
          </p>

          {seoKeywordsUsed.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-zinc-400">Local SEO tags:</span>
              {seoKeywordsUsed.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}

          {copyFailed && (
            <div className="mt-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              <p className="font-semibold">Your QR scanner browser blocked automatic copy.</p>
              <p className="mt-1 text-amber-100/90">
                Long-press the selected review box above &rarr; tap <strong>Copy</strong>, then tap <strong>Open Google Reviews</strong> below.
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={handleCopyAndOpenMaps}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 font-display text-base font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 active:scale-[0.99]"
            >
              <ExternalLink className="h-5 w-5" />
              Copy &amp; Open Google Reviews
            </button>
            <button
              type="button"
              onClick={handleCopyOnly}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-zinc-700 bg-zinc-800/80 px-4 py-3.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-700"
            >
              {justCopyOnly ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Only
                </>
              )}
            </button>
          </div>

          <div className="mt-2.5 text-center">
            <a
              href={targetMapsUrl || googleMapsReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                fetch('/api/review-ai/track-redirect', { method: 'POST', keepalive: true }).catch(() => {});
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-300 underline hover:text-white"
            >
              Already copied? Open Google Reviews directly
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {copiedState && !copyFailed && (
            <div className="mt-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <p className="font-semibold">Review copied to your clipboard!</p>
              <p className="mt-1 text-emerald-200/80">
                1. Tap the review box in Google Maps &rarr; 2. Tap <strong>Paste</strong> &rarr; 3. Tap <strong>Post</strong>.
              </p>
              <a
                href={targetMapsUrl || googleMapsReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-300 underline"
              >
                Did Google Reviews not open? Tap here to launch it
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
