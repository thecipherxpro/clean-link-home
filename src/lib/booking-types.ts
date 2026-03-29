import type { Tables } from '@/integrations/supabase/types';
import type { TranslationKey } from '@/i18n/translations';
import type { LucideIcon } from 'lucide-react';
import type { NavigateFunction, Location } from 'react-router-dom';

export type Booking = Tables<'bookings'>;

/** Shape of an extra item stored in the booking JSON `extras` column */
export interface BookingExtra {
  name?: string;
  name_en?: string;
  name_pt?: string;
  price?: number;
}

/** Resolved extras – can be a string shorthand or a full object */
export type BookingExtraItem = string | BookingExtra;

/** Props for the translation function */
export type TranslateFn = (key: TranslationKey) => string;

/** Profile shape used in headers / sheets */
export interface ProfileSummary {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
}

/** Menu item for profile sheet navigation */
export interface ProfileMenuItem {
  icon: LucideIcon;
  label: string;
  path: string;
}

/** Language code */
export type LanguageCode = 'en' | 'pt';

export interface BookingAddress {
  label: string;
  street: string;
  city: string;
  postal_code?: string;
  state_province?: string | null;
  country?: string | null;
  property_type?: string;
  num_bedrooms?: number;
  has_pets?: boolean;
  pet_type?: string | null;
  pet_caged?: boolean | null;
  instructions?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  is_self?: boolean;
}

export interface BookingPackage {
  name_en: string;
  name_pt: string;
}

export type BookingWithRelations = Booking & {
  addresses: BookingAddress | null;
  packages: BookingPackage | null;
};

export const statusConfig: Record<string, { color: string; dot: string }> = {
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
