import type { Metadata } from 'next';
import { ReviewAiShell } from '@/components/review-ai/ReviewAiShell';

export const metadata: Metadata = {
  title: 'AI Google Review Assistant | Dangal Gym Awadhpuri Bhopal',
  description:
    'Scan, generate a quick personalized review for Dangal Gym Awadhpuri Bhopal (2 B, near SBI Bank, Samanvay Nagar), and post directly on Google Reviews.',
  alternates: {
    canonical: '/review-ai',
  },
  openGraph: {
    title: 'Leave a 15-Second AI Review | Dangal Gym Awadhpuri Bhopal',
    description:
      'Tap what you loved at Dangal Gym Awadhpuri, generate your personalized review, and post directly on Google Reviews.',
    url: 'https://dangalgym.xyz/review-ai',
    images: [{ url: 'https://dangalgym.xyz/dangal.png', width: 1200, height: 630 }],
  },
};

export default function ReviewAiPage() {
  return <ReviewAiShell initialMode="review" />;
}
