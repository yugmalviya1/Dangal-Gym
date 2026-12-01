import {
  Dumbbell,
  Award,
  Sparkles,
  Flame,
  HeartPulse,
  TrendingUp,
  ShieldCheck,
  Smile,
  Star,
} from 'lucide-react';

const ICON_MAP: Record<string, typeof Star> = {
  dumbbell: Dumbbell,
  award: Award,
  sparkles: Sparkles,
  flame: Flame,
  heart: HeartPulse,
  trending: TrendingUp,
  shield: ShieldCheck,
  smile: Smile,
};

export function CategoryIcon({
  name,
  className = 'w-4 h-4',
}: {
  name?: string;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Star;
  return <Icon className={className} />;
}
