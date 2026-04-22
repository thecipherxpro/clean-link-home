/**
 * ─── APPLICATION SERVICE ───
 * Handles job application mutations (accept, reject, apply).
 * Used by CustomerPostedJobs and ProviderJobs pages.
 */
import { supabase } from '@/integrations/supabase/client';

// ── Accept an application (assign provider, reject others) ──
export async function acceptApplication(applicationId: string, bookingId: string, providerId: string) {
  // 1. Accept this application
  const { error: e1 } = await supabase
    .from('job_applications')
    .update({ status: 'accepted' })
    .eq('id', applicationId);
  if (e1) throw e1;

  // 2. Assign provider and update booking status
  const { error: e2 } = await supabase
    .from('bookings')
    .update({ provider_id: providerId, status: 'accepted' })
    .eq('id', bookingId);
  if (e2) throw e2;

  // 3. Reject all other pending applications for this booking
  await supabase
    .from('job_applications')
    .update({ status: 'rejected' })
    .eq('booking_id', bookingId)
    .neq('id', applicationId)
    .eq('status', 'pending');
}

// ── Reject a single application ──
export async function rejectApplication(applicationId: string) {
  const { error } = await supabase
    .from('job_applications')
    .update({ status: 'rejected' })
    .eq('id', applicationId);
  if (error) throw error;
}

// ── Apply to a job ──
export async function applyToJob(bookingId: string, providerId: string, message?: string) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'apply-to-job',
      bookingId,
      providerId,
      message: message || null,
    },
  });

  return { data, error };
}
