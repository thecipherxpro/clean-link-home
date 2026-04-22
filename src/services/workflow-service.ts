import { supabase } from '@/integrations/supabase/client';
import type { BookingFull } from '@/lib/booking-types';

export async function ensureCurrentUserBootstrap(metadata: {
  role: 'customer' | 'provider';
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  country?: 'PT' | 'CA' | null;
}) {
  const { data, error } = await supabase.rpc('ensure_user_bootstrap', {
    _user_id: (await supabase.auth.getUser()).data.user?.id,
    _role: metadata.role,
    _first_name: metadata.firstName ?? '',
    _last_name: metadata.lastName ?? '',
    _phone: metadata.phone ?? null,
    _country: metadata.country ?? null,
  });

  if (error) throw error;
  return data;
}

export async function acceptApplicationWithPayment(params: {
  applicationId: string;
  bookingId: string;
  providerId: string;
}) {
  const { error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'accept-application',
      applicationId: params.applicationId,
      bookingId: params.bookingId,
      providerId: params.providerId,
    },
  });

  if (error) throw error;
}

export async function rejectApplicationWorkflow(applicationId: string) {
  const { error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'reject-application',
      applicationId,
    },
  });

  if (error) throw error;
}

export async function updateActiveBookingStatus(
  bookingId: string,
  status: BookingFull['status'],
  extra?: Record<string, unknown>,
) {
  const { error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'update-booking-status',
      bookingId,
      status,
      extra: extra ?? {},
    },
  });

  if (error) throw error;
}

export async function completeActiveBooking(bookingId: string, completionPhotoUrl: string) {
  const { error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'complete-booking',
      bookingId,
      completionPhotoUrl,
    },
  });

  if (error) throw error;
}

export async function applyExtraTimeApproval(requestId: string, bookingId: string, minutes: number, approved: boolean) {
  const { error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'respond-extra-time',
      requestId,
      bookingId,
      minutes,
      approved,
    },
  });

  if (error) throw error;
}

export async function requestExtraTime(params: {
  bookingId: string;
  providerId: string;
  reason: string;
  minutes?: number;
}) {
  const { error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'request-extra-time',
      bookingId: params.bookingId,
      providerId: params.providerId,
      reason: params.reason,
      minutes: params.minutes ?? 20,
    },
  });

  if (error) throw error;
}
