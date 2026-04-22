/**
 * ─── PROFILE SERVICE ───
 * All profile-related database operations.
 * Keeps settings pages free of direct supabase calls.
 */
import { supabase } from '@/integrations/supabase/client';

export interface ProfileUpdatePayload {
  first_name: string;
  last_name: string;
  phone: string | null;
  language: string;
  bio?: string | null;
  transport?: string | null;
  ok_with_pets?: boolean;
  years_experience?: number | null;
  avatar_url?: string | null;
}

// ── Update a user's profile ──
export async function updateProfile(userId: string, payload: ProfileUpdatePayload) {
  return supabase.from('profiles').update(payload).eq('user_id', userId);
}

// ── Fetch a mini profile (used in active job pages) ──
export interface MiniProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone: string | null;
}

export async function fetchMiniProfile(userId: string): Promise<MiniProfile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('first_name, last_name, avatar_url, phone')
    .eq('user_id', userId)
    .single();
  return data ?? null;
}

export interface ProviderPayoutPayload {
  user_id: string;
  iban: string;
  legal_full_name: string;
  street: string;
  city: string;
  postal_code: string;
  country: string;
  date_of_birth: string;
}

export async function upsertProviderPayoutInfo(payload: ProviderPayoutPayload, existingId?: string) {
  if (existingId) {
    return supabase.from('provider_payout_info').update(payload).eq('id', existingId);
  }

  return supabase.from('provider_payout_info').insert(payload);
}

// ── Upload avatar and return public URL ──
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${userId}/avatar.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${publicUrl}?t=${Date.now()}`;
}
