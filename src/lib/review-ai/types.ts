export interface ReviewCategory {
  id: string;
  label: string;
  icon: string;
  seoTerms: string[];
}

export interface GymLocationConfig {
  id: string;
  name: string;
  legalName?: string;
  tagline: string;
  address: string;
  neighborhood: string;
  city: string;
  phone: string;
  timings: string;
  googlePlaceId: string;
  googleReviewUrl: string;
  seoKeywords: string[];
  categories: ReviewCategory[];
}

export interface FeedbackEntry {
  id: string;
  locationId: string;
  rating: number;
  message: string;
  createdAt: string;
}

export interface ReviewAnalytics {
  totalGenerated: number;
  totalRedirects: number;
  geminiCount: number;
  builtinCount: number;
  categoryCounts: Record<string, number>;
  recentFeedback: FeedbackEntry[];
}

export interface ReviewStore {
  activeLocationId: string;
  geminiApiKey: string;
  geminiModel: string;
  locations: GymLocationConfig[];
  analytics: ReviewAnalytics;
}

export type ReviewTone = 'natural' | 'punchy' | 'detailed';
