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

/** @deprecated Use BOOKING_STATUS_CONFIG from '@/lib/constants' */
export { BOOKING_STATUS_CONFIG as statusConfig } from './constants';
