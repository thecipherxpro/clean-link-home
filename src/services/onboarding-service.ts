/**
 * ─── ONBOARDING SERVICE ───
 * Handles onboarding completion mutations.
 * Used by Onboarding and ProviderOnboarding pages.
 */
import { supabase } from '@/integrations/supabase/client';
import type { AddressPayload } from './address-service';

export interface OnboardingProfilePayload {
  first_name: string;
  last_name: string;
  phone: string;
  gender: 'male' | 'female' | 'other';
}

export interface ProviderOnboardingPayload extends OnboardingProfilePayload {
  bio: string;
  transport: string;
  ok_with_pets: boolean;
  years_experience: number;
  cleaning_types: string[];
  languages_spoken: string[];
  avatar_url?: string | null;
}

/** Save profile data + address + mark onboarding complete in one flow */
export async function completeOnboarding(
  userId: string,
  profile: OnboardingProfilePayload,
  address: Omit<AddressPayload, 'user_id'>
) {
  // 1. Update profile
  const { error: profileError } = await supabase
    .from('profiles')
    .update(profile)
    .eq('user_id', userId);
  if (profileError) throw profileError;

  // 2. Insert address
  const { error: addressError } = await supabase
    .from('addresses')
    .insert({ ...address, user_id: userId });
  if (addressError) throw addressError;

  // 3. Mark complete
  const { error: completeError } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true })
    .eq('user_id', userId);
  if (completeError) throw completeError;
}

/** Save provider-specific profile + address + mark onboarding complete */
export async function completeProviderOnboarding(
  userId: string,
  profile: ProviderOnboardingPayload,
  address: Omit<AddressPayload, 'user_id'>
) {
  const { error: profileError } = await supabase
    .from('profiles')
    .update(profile)
    .eq('user_id', userId);
  if (profileError) throw profileError;

  const { error: addressError } = await supabase
    .from('addresses')
    .insert({ ...address, user_id: userId });
  if (addressError) throw addressError;

  const { error: completeError } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true })
    .eq('user_id', userId);
  if (completeError) throw completeError;
}
