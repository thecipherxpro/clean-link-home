import { Sparkles, Trophy, Star, ShieldCheck, Flame } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface ProfileBadgeDef {
  icon: LucideIcon;
  label: string;
  labelPt: string;
  colorClass: string;
}

interface BadgeInput {
  role: 'customer' | 'provider';
  createdAt: string; // ISO date
  bookingCount: number;
  avgRating: number;
  reviewCount: number;
  isVerified?: boolean;
}

export function getProfileBadges(input: BadgeInput): ProfileBadgeDef[] {
  const badges: ProfileBadgeDef[] = [];
  const daysSinceCreation = Math.floor(
    (Date.now() - new Date(input.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  if (input.role === 'customer') {
    if (daysSinceCreation < 20) {
      badges.push({
        icon: Sparkles,
        label: 'New Customer',
        labelPt: 'Novo Cliente',
        colorClass: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      });
    }
    if (input.bookingCount >= 10) {
      badges.push({
        icon: Trophy,
        label: 'The Big Booker',
        labelPt: 'Grande Reservador',
        colorClass: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      });
    }
    if (input.reviewCount > 0 && input.avgRating === 5) {
      badges.push({
        icon: Star,
        label: 'Perfect Rating',
        labelPt: 'Avaliação Perfeita',
        colorClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      });
    }
  }

  if (input.role === 'provider') {
    if (daysSinceCreation < 20) {
      badges.push({
        icon: Sparkles,
        label: 'New',
        labelPt: 'Novo',
        colorClass: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      });
    }
    if (input.isVerified) {
      badges.push({
        icon: ShieldCheck,
        label: 'Verified',
        labelPt: 'Verificado',
        colorClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      });
    }
    if (input.reviewCount > 0 && input.avgRating === 5) {
      badges.push({
        icon: Flame,
        label: 'Book Me Now',
        labelPt: 'Reserve Agora',
        colorClass: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      });
    }
  }

  return badges;
}
