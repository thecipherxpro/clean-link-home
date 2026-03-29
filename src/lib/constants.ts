/**
 * ─── SINGLE SOURCE OF TRUTH ───
 * All shared business constants, maps, and helpers live here.
 * Import from '@/lib/constants' — never re-declare locally.
 */

// ─── Platform Economics ───
export const PLATFORM_FEE_PERCENT = 0.15;

export function calcPlatformFee(total: number): number {
  return Math.round(total * PLATFORM_FEE_PERCENT * 100) / 100;
}

export function calcProviderEarnings(total: number): number {
  return Math.round(total * (1 - PLATFORM_FEE_PERCENT) * 100) / 100;
}

// ─── Booking Frequencies & Discounts ───
export type Frequency = 'once' | 'weekly' | 'biweekly' | 'monthly';

export const DISCOUNT_MAP: Record<Frequency, number> = {
  once: 0,
  weekly: 10,
  biweekly: 5,
  monthly: 0,
};

export interface FrequencyOption {
  key: Frequency;
  label_en: string;
  label_pt: string;
  desc_en: string;
  desc_pt: string;
}

export const FREQUENCY_OPTIONS: FrequencyOption[] = [
  { key: 'once', label_en: 'One-time', label_pt: 'Única vez', desc_en: 'Single booking', desc_pt: 'Reserva única' },
  { key: 'weekly', label_en: 'Weekly', label_pt: 'Semanal', desc_en: 'Every week', desc_pt: 'Toda semana' },
  { key: 'biweekly', label_en: 'Bi-weekly', label_pt: 'Quinzenal', desc_en: 'Every 2 weeks', desc_pt: 'A cada 2 semanas' },
  { key: 'monthly', label_en: 'Monthly', label_pt: 'Mensal', desc_en: 'Once a month', desc_pt: 'Uma vez por mês' },
];

export const FREQ_LABELS: Record<Frequency, { en: string; pt: string }> = {
  once: { en: 'One-time', pt: 'Única vez' },
  weekly: { en: 'Weekly', pt: 'Semanal' },
  biweekly: { en: 'Bi-weekly', pt: 'Quinzenal' },
  monthly: { en: 'Monthly', pt: 'Mensal' },
};

// ─── Schedule mapping (frequency → DB enum) ───
export const FREQ_TO_SCHEDULE: Record<string, 'weekly' | 'biweekly' | 'monthly'> = {
  weekly: 'weekly',
  biweekly: 'biweekly',
  monthly: 'monthly',
};

// ─── Property / Package Mapping ───
export function bedroomToPackageType(beds: number): string {
  if (beds === 0) return 'bachelor';
  if (beds === 1) return '1bed';
  if (beds === 2) return '2bed';
  if (beds === 3) return '3bed';
  return '4bed';
}

// ─── Booking Status Config ───
export const BOOKING_STATUS_CONFIG: Record<string, { color: string; dot: string }> = {
  posted: { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', dot: 'bg-amber-500' },
  applied: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', dot: 'bg-blue-500' },
  accepted: { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', dot: 'bg-emerald-500' },
  on_the_way: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', dot: 'bg-blue-500' },
  arrived: { color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300', dot: 'bg-indigo-500' },
  job_started: { color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300', dot: 'bg-violet-500' },
  in_progress: { color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300', dot: 'bg-violet-500' },
  completed: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', dot: 'bg-green-500' },
  cancelled: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', dot: 'bg-red-500' },
};

export const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'] as const;

// ─── Storage Keys ───
export const STORAGE_KEYS = {
  REMEMBER_EMAIL: 'clinlix_remember_email',
} as const;

// ─── Icon palette (shared across all icon files) ───
export const ICON_PALETTE = {
  FILL: 'hsl(var(--purple-icon))',
  BG: 'hsl(var(--purple-icon-bg) / 0.12)',
  FILL_HALF: 'hsl(var(--purple-icon) / 0.5)',
  FILL_LIGHT: 'hsl(var(--purple-icon) / 0.15)',
  FG: 'hsl(var(--card))',
} as const;
