import { Zap, CalendarCheck2, Award, BadgeCheck, Crown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface ProfileBadgeDef {
  icon: LucideIcon;
  label: string;
  labelPt: string;
  colorClass: string;
  /** Solid color for the avatar overlay circle */
  overlayColor: string;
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
        overlayColor: 'bg-blue-500',
      });
    }
    if (input.bookingCount >= 10) {
      badges.push({
        icon: CalendarCheck,
        label: 'Big Booker',
        labelPt: 'Grande Reservador',
        colorClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
        overlayColor: 'bg-emerald-500',
      });
    }
    if (input.reviewCount > 0 && input.avgRating === 5) {
      badges.push({
        icon: Star,
        label: 'Top Rated',
        labelPt: 'Melhor Avaliado',
        colorClass: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
        overlayColor: 'bg-amber-500',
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
        overlayColor: 'bg-blue-500',
      });
    }
    if (input.isVerified) {
      badges.push({
        icon: ShieldCheck,
        label: 'Verified',
        labelPt: 'Verificado',
        colorClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
        overlayColor: 'bg-emerald-500',
      });
    }
    if (input.reviewCount > 0 && input.avgRating === 5) {
      badges.push({
        icon: Star,
        label: 'Book Me Now',
        labelPt: 'Reserve Agora',
        colorClass: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
        overlayColor: 'bg-amber-500',
      });
    }
  }

  return badges;
}
