import type { Metadata } from 'next';
import { ReviewAiShell } from '@/components/review-ai/ReviewAiShell';

export const metadata: Metadata = {
  title: 'QR Studio & Local SEO Control | Dangal Gym Awadhpuri Bhopal',
  description: 'Generate printable QR standees and configure Google Reviews redirect for Dangal Gym Awadhpuri Bhopal.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ReviewAiAdminPage() {
  return <ReviewAiShell initialMode="admin" />;
}
