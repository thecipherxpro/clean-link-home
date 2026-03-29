/**
 * ─── BOOKING SERVICE ───
 * All booking-related database operations live here.
 * Components call these functions instead of using supabase directly.
 * This keeps UI code clean and business logic testable.
 */
import { supabase } from '@/integrations/supabase/client';
import type { BookingFull } from '@/lib/booking-types';

// ── Fetch a single booking with all related data ──
export async function fetchBookingFull(bookingId: string): Promise<BookingFull | null> {
  const { data } = await supabase
    .from('bookings')
    .select(
      '*, addresses(label, street, city, postal_code, state_province, country, contact_name, contact_phone, is_self, num_bedrooms, property_type, has_pets, pet_type, pet_caged, instructions), packages(name_en, name_pt, base_time_minutes, base_price)'
    )
    .eq('id', bookingId)
    .single();
  return (data as BookingFull | null) ?? null;
}

// ── Update booking status ──
export async function updateBookingStatus(
  bookingId: string,
  status: 'posted' | 'applied' | 'accepted' | 'on_the_way' | 'arrived' | 'job_started' | 'in_progress' | 'completed' | 'cancelled'
) {
  return supabase.from('bookings').update({ status }).eq('id', bookingId);
}

// ── Complete a job (provider uploads photo + marks complete) ──
export async function completeJob(bookingId: string, photoUrl: string) {
  return supabase.from('bookings').update({
    status: 'completed',
    completion_photo_url: photoUrl,
  }).eq('id', bookingId);
}

// ── Upload completion photo and return public URL ──
export async function uploadCompletionPhoto(bookingId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${bookingId}/completion.${ext}`;
  const { error } = await supabase.storage.from('job-photos').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data: { publicUrl } } = supabase.storage.from('job-photos').getPublicUrl(path);
  return publicUrl;
}
