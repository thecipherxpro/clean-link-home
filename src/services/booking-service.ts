/**
 * ─── BOOKING SERVICE ───
 * All booking-related database operations live here.
 * Components call these functions instead of using supabase directly.
 * This keeps UI code clean and business logic testable.
 */
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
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

// ── Create a single booking ──
export interface CreateBookingPayload {
  customer_id: string;
  address_id: string;
  package_id: string;
  scheduled_date: string;
  scheduled_time: string;
  extras: Json;
  total_price: number;
  total_time_minutes: number;
  notes: string | null;
  status: 'posted';
  schedule_id?: string;
}

export async function createBooking(payload: CreateBookingPayload) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'create-booking',
      booking: payload,
    },
  });

  if (error) {
    return { data: null, error };
  }

  return { data, error: data?.error ? new Error(data.error) : null };
}

/** Batch-insert multiple bookings (for recurring schedules) */
export async function createBookings(payloads: CreateBookingPayload[]) {
  return supabase.from('bookings').insert(payloads).select('id');
}

// ── Create a recurring schedule ──
export interface CreateSchedulePayload {
  customer_id: string;
  address_id: string;
  package_id: string;
  frequency: 'weekly' | 'biweekly' | 'monthly';
  preferred_day: number;
  preferred_time: string;
  start_date: string;
  end_date: string | null;
  total_price_per_visit: number;
  discount_percent: number;
  extras: Json;
  notes: string | null;
}

export async function createSchedule(payload: CreateSchedulePayload) {
  return supabase.from('recurring_schedules').insert(payload).select('id').single();
}

export async function createRecurringBookingWorkflow(payload: {
  schedule: CreateSchedulePayload;
  bookings: Omit<CreateBookingPayload, 'schedule_id'>[];
}) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'create-recurring-bookings',
      schedule: payload.schedule,
      bookings: payload.bookings,
    },
  });

  if (error) {
    return { data: null, error };
  }

  return { data, error: data?.error ? new Error(data.error) : null };
}
