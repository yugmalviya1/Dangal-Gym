import { GoogleGenAI } from '@google/genai';
import type { GymLocationConfig, ReviewCategory, ReviewTone } from './types';

/**
 * Hybrid Local-SEO Review Generator for Dangal Gym Awadhpuri Bhopal
 * - Uses Google Gemini API when GEMINI_API_KEY is configured (env or store)
 * - Falls back seamlessly to a rich combinatorial Local-SEO natural language engine
 */

const CATEGORY_OBSERVATIONS: Record<string, string[]> = {
  equipment: [
    'With 3 full floors and 3,500 sq.ft of training space, the strength zone has heavy dumbbells, Olympic squat racks, and Hammer Strength & Being Strong machines so you never wait for equipment.',
    'From heavy compound lifts on Floor 1 to biomechanical isolation machines on Floor 2, the gym equipment is well-maintained and ideal for serious strength training.',
    'Having two dedicated floors just for strength and free weights makes progressive overload effortless, even during peak evening hours.',
    'The weights floor is seriously well-stocked with Olympic barbells, bumper plates, and sturdy benches that make heavy training days smooth.',
  ],
  trainers: [
    'The certified personal trainers actually watch your posture and give practical cues on form instead of leaving you to guess.',
    'Big shoutout to the coaches—they keep the energy high, correct lifting technique right away, and customize routines to your exact fitness level.',
    'Having knowledgeable, approachable trainers on the floor makes a huge difference when you are pushing new personal records safely.',
    'The coaching team takes genuine interest in every member, building structured workout and diet guidance that keeps you progressing week after week.',
  ],
  cleanliness: [
    'The entire 3-floor facility is 100% air-conditioned, and the workout floor, mats, and lockers stay spotless and sanitized all day.',
    'Weights are always racked neatly and the hygiene standards are top-notch, making every workout feel fresh and comfortable.',
    'You can tell the team cares about maintenance—great ventilation, clean mirrors, tidy changing rooms, and well-serviced machines.',
    'Cleanliness and 100% AC comfort are among the first things you notice here; from the cardio deck to the free weights, everything is well-kept.',
  ],
  vibe: [
    'As a family fitness club, it offers a safe, respectful, and motivating environment—especially comfortable and welcoming for women members.',
    'Everyone trains with focus and zero ego, and the 24/7 CCTV surveillance and professional crowd give the whole space a great vibe.',
    'There is an unbeatable workout atmosphere here—good music, supportive members, and staff near SBI Bank Awadhpuri who genuinely know your name.',
    'Walking in immediately puts you in the zone; it feels like a real Awadhpuri fitness community built around consistency and respect.',
  ],
  cardio: [
    'The 3rd-floor cardio and studio arena is packed with commercial treadmills, spin cycles, CrossFit turf, and high-energy Zumba & Yoga batches.',
    'Love having a dedicated studio floor for Zumba, aerobics, and yoga alongside the strength floors so endurance and mobility flow together.',
    'The cardio deck and functional zone make it super easy to mix heavy lifting days with fun, high-calorie-burn group fitness sessions.',
  ],
  results: [
    'Sticking to my routine and customized diet plan here has delivered visible progress in both strength and fat loss over the last few months.',
    'Between the InBody tracking, structured coaching, and consistent floor support, my stamina and body transformation have been incredible.',
    'If you are serious about weight loss or lean muscle building in Awadhpuri, this gym gives you every tool and coach needed to stay locked in.',
  ],
  value: [
    'With morning timings from 5:30 AM to 11:00 AM and evening hours from 5:00 PM to 10:00 PM, fitting workouts into a busy schedule is super convenient.',
    'For a 3-floor air-conditioned gym in Samanvay Nagar, Awadhpuri, the membership value and coaching support are honestly unmatched.',
    'Zero gimmicks and great value for money—plus you can even try it out before committing, and the facilities beat crowded single-room gyms easily.',
  ],
  beginners: [
    'Even if you are a complete beginner, the trainers make you feel comfortable and walk you through every machine step by step without intimidation.',
    'Super beginner-friendly gym in Awadhpuri—nobody judges, and coaches gladly help you build proper form and confidence from day one.',
    'Getting back into a routine was effortless thanks to the welcoming staff right here near SBI Bank in Samanvay Nagar.',
  ],
};

const GENERIC_CATEGORY_TEMPLATES = [
  (label: string, term: string) =>
    `The ${label.toLowerCase()} really stood out—great attention to ${term} throughout my session.`,
  (label: string, term: string) =>
    `One of the best parts of training here is the ${label.toLowerCase()}, especially when it comes to ${term}.`,
  (label: string, term: string) =>
    `Really impressed with the ${term} and overall ${label.toLowerCase()} during my workout.`,
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOpenings({
  businessName,
  areaPhrase,
  rating,
  tone,
}: {
  businessName: string;
  areaPhrase: string;
  rating: number;
  tone: ReviewTone;
}) {
  const isFiveStar = rating >= 5;
  const isFourStar = rating === 4;

  if (tone === 'punchy') {
    return [
      `Had a killer workout at ${businessName}${areaPhrase}.`,
      `Hands down the best gym in Awadhpuri—${businessName} never misses!`,
      `Great training session today at ${businessName}${areaPhrase}!`,
      `Solid morning workout at ${businessName} near SBI Bank, Samanvay Nagar.`,
    ];
  }

  if (tone === 'detailed') {
    return [
      `I have been training at ${businessName}${areaPhrase}, and it is easily the best gym in Awadhpuri I have joined.`,
      `Wanted to share an honest review after putting in weeks of consistent workouts at ${businessName}${areaPhrase}.`,
      `If you are searching for a reliable gym in Awadhpuri, ${businessName} near SBI Bank in Samanvay Nagar deserves a visit.`,
    ];
  }

  if (!isFiveStar && !isFourStar) {
    return [
      `Visited ${businessName}${areaPhrase} recently and wanted to leave an honest note on my session.`,
      `Trained at ${businessName}${areaPhrase} today—here is what stood out from my workout.`,
    ];
  }

  return [
    `Really enjoying my workouts at ${businessName}${areaPhrase}.`,
    `Hands down the best gym in Awadhpuri—training at ${businessName} has been awesome.`,
    `Had another great session at ${businessName} near SBI Bank, Samanvay Nagar today.`,
    `Been working out at ${businessName}${areaPhrase} and the overall experience has been top-tier.`,
    isFiveStar
      ? `Five stars for ${businessName}—every session in this 3-floor gym leaves me feeling stronger.`
      : `Had a really positive experience training at ${businessName}${areaPhrase}.`,
  ];
}

function buildClosings({
  businessName,
  city,
  tone,
  rating,
}: {
  businessName: string;
  city: string;
  tone: ReviewTone;
  rating: number;
}) {
  const cityTag = city ? ` in ${city}` : '';
  if (tone === 'punchy') {
    return [
      `Highly recommend ${businessName} if you are looking for a great gym in Awadhpuri!`,
      `Definitely the top fitness spot in Samanvay Nagar, Awadhpuri.`,
      `Will be back for tomorrow's batch—big thumbs up!`,
    ];
  }
  if (rating <= 3) {
    return [
      `Looking forward to seeing things keep improving on my next visit.`,
      `Appreciate the effort from the team and hope to see even better sessions ahead.`,
    ];
  }
  return [
    `Highly recommend ${businessName} to anyone looking for a reliable gym in Awadhpuri${cityTag}.`,
    `If you are hunting for a serious yet welcoming fitness center in Awadhpuri${cityTag}, definitely give this place a try.`,
    `Excited to keep hitting my fitness goals here—strongly recommend checking it out!`,
    `Easily the go-to gym in Awadhpuri for anyone wanting real results${cityTag}.`,
  ];
}

function extractMatchedKeywords(
  text: string,
  location: GymLocationConfig,
  selectedCategories: ReviewCategory[]
): string[] {
  const lower = text.toLowerCase();
  const candidates = new Set<string>([
    location.name,
    location.city,
    location.neighborhood,
    ...(location.seoKeywords || []),
    ...selectedCategories.flatMap((c) => c.seoTerms || [c.label]),
  ]);

  const matched: string[] = [];
  for (const item of candidates) {
    const clean = (item || '').trim();
    if (!clean) continue;
    if (lower.includes(clean.toLowerCase())) {
      matched.push(clean);
    }
  }
  return matched.slice(0, 6);
}

function generateBuiltInReview({
  location,
  selectedCategories,
  tone,
  highlight,
  rating,
}: {
  location: GymLocationConfig;
  selectedCategories: ReviewCategory[];
  tone: ReviewTone;
  highlight: string;
  rating: number;
}) {
  const city = (location.city || '').trim();
  const neighborhood = (location.neighborhood || '').trim();
  const areaParts = [neighborhood, city].filter(Boolean);
  const areaPhrase = areaParts.length ? ` in ${areaParts.join(', ')}` : '';

  const opening = pickRandom(
    buildOpenings({
      businessName: location.name,
      areaPhrase,
      rating,
      tone,
    })
  );

  const shuffledCats = shuffle(selectedCategories);
  const maxObservations = tone === 'punchy' ? 1 : tone === 'detailed' ? 3 : 2;
  const chosenCats = shuffledCats.slice(0, Math.min(maxObservations, shuffledCats.length));

  const bodySentences = chosenCats.map((cat) => {
    const presetList = CATEGORY_OBSERVATIONS[cat.id];
    if (presetList && presetList.length) {
      return pickRandom(presetList);
    }
    const term = pickRandom(cat.seoTerms?.length ? cat.seoTerms : [cat.label.toLowerCase()]);
    const tmpl = pickRandom(GENERIC_CATEGORY_TEMPLATES);
    return tmpl(cat.label, term);
  });

  if (highlight && highlight.trim()) {
    const cleanHighlight = highlight.trim().replace(/\.+$/, '');
    const connectors = [
      `Personal highlight: ${cleanHighlight}.`,
      `Also worth mentioning—${cleanHighlight.charAt(0).toLowerCase()}${cleanHighlight.slice(1)}.`,
      `Special shoutout: ${cleanHighlight}.`,
    ];
    bodySentences.push(pickRandom(connectors));
  }

  const extraSeo = shuffle(location.seoKeywords || []).find(
    (kw) =>
      !bodySentences.join(' ').toLowerCase().includes(kw.toLowerCase()) &&
      kw.toLowerCase() !== location.name.toLowerCase()
  );

  if (tone === 'detailed' && extraSeo && bodySentences.length < 4) {
    bodySentences.push(
      `Whether your focus is ${extraSeo.toLowerCase()} or simply staying consistent, the setup here makes it easy to stay locked in.`
    );
  }

  const closing = pickRandom(
    buildClosings({
      businessName: location.name,
      city: city || neighborhood,
      tone,
      rating,
    })
  );

  const review = [opening, ...bodySentences, closing].join(' ').replace(/\s+/g, ' ').trim();
  const seoKeywordsUsed = extractMatchedKeywords(review, location, selectedCategories);

  return {
    review,
    provider: 'builtin-seo' as const,
    seoKeywordsUsed,
  };
}

async function generateWithGemini({
  apiKey,
  model,
  location,
  selectedCategories,
  tone,
  highlight,
  rating,
}: {
  apiKey: string;
  model: string;
  location: GymLocationConfig;
  selectedCategories: ReviewCategory[];
  tone: ReviewTone;
  highlight: string;
  rating: number;
}) {
  const lengthGuide =
    tone === 'punchy'
      ? '2 concise sentences (around 30-45 words)'
      : tone === 'detailed'
        ? '4 to 5 natural sentences (around 75-110 words)'
        : '3 natural sentences (around 45-70 words)';

  const categoryLabels = selectedCategories.map((c) => c.label).join(', ');
  const seoHints = [
    location.name,
    location.city,
    location.neighborhood,
    ...(location.seoKeywords || []),
    ...selectedCategories.flatMap((c) => c.seoTerms || []),
  ]
    .filter(Boolean)
    .slice(0, 10)
    .join(', ');

  const prompt = [
    `Write a unique, authentic, first-person Google Maps customer review for "${location.name}" located at ${location.address || `${location.neighborhood}, ${location.city}`}.`,
    `Gym details for accuracy (use naturally only if relevant, do not dump all facts): 3-floor 3500 sq.ft facility near SBI Bank in Samanvay Nagar, Awadhpuri, Bhopal; morning timings 5:30 AM–11:00 AM, evening 5:00 PM–10:00 PM (Mon–Sat); strength training, cardio, Zumba, Yoga, certified trainers, 100% AC, women-safe family fitness club.`,
    `Rating context: ${rating}/5 stars.`,
    `What the member liked: ${categoryLabels || 'overall workout experience'}.`,
    highlight?.trim() ? `Specific personal detail to include naturally: "${highlight.trim()}".` : '',
    `Length & style: ${lengthGuide}. Sound like a real local gym member in Bhopal—warm, conversational, specific, never robotic, never over-the-top marketing copy, and no hashtags or emojis.`,
    `Local SEO goal: Naturally weave in 1 to 2 core phrases like "best gym in Awadhpuri", "gym in Awadhpuri", or "gym in Awadhpuri, Bhopal" alongside relevant highlight terms ONLY where they fit smoothly in speech (do NOT keyword-stuff): ${seoHints}.`,
    `Output ONLY the plain review text with no quotes or preamble.`,
  ]
    .filter(Boolean)
    .join('\n');

  const ai = new GoogleGenAI({ apiKey });
  const candidateModels = Array.from(
    new Set([model || 'gemini-3.8-flash', 'gemini-3.8-flash', 'gemini-flash-latest'])
  );

  let text = '';
  let lastError: Error | null = null;
  for (const candidateModel of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: candidateModel,
        contents: prompt,
        config: {
          temperature: 0.92,
          maxOutputTokens: 240,
        },
      });
      text = response.text?.trim() || '';
      if (text) break;
    } catch (err) {
      lastError = err as Error;
    }
  }

  if (!text) {
    throw lastError || new Error('Gemini API returned empty text');
  }

  const cleaned = text.replace(/^["']|["']$/g, '').trim();
  return {
    review: cleaned,
    provider: 'gemini' as const,
    seoKeywordsUsed: extractMatchedKeywords(cleaned, location, selectedCategories),
  };
}

export async function generateSeoReview({
  location,
  categoryIds = [],
  tone = 'natural',
  highlight = '',
  rating = 5,
  apiKey = '',
  model = 'gemini-3.8-flash',
}: {
  location: GymLocationConfig;
  categoryIds?: string[];
  tone?: ReviewTone;
  highlight?: string;
  rating?: number;
  apiKey?: string;
  model?: string;
}) {
  const availableCategories = location.categories || [];
  let selectedCategories = availableCategories.filter((c) => categoryIds.includes(c.id));
  if (!selectedCategories.length && availableCategories.length) {
    selectedCategories = [availableCategories[0], availableCategories[1]].filter(Boolean);
  }

  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (effectiveKey) {
    try {
      return await generateWithGemini({
        apiKey: effectiveKey,
        model: process.env.GEMINI_MODEL || model || 'gemini-3.8-flash',
        location,
        selectedCategories,
        tone,
        highlight,
        rating,
      });
    } catch (err) {
      console.warn('[SEO Generator] Gemini fallback triggered:', (err as Error).message);
      const fallback = generateBuiltInReview({
        location,
        selectedCategories,
        tone,
        highlight,
        rating,
      });
      return {
        ...fallback,
        fallbackReason: (err as Error).message,
      };
    }
  }

  return generateBuiltInReview({
    location,
    selectedCategories,
    tone,
    highlight,
    rating,
  });
}
