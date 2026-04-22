/**
 * ─── APPLICATION SERVICE ───
 * Handles job application mutations (accept, reject, apply).
 * Used by CustomerPostedJobs and ProviderJobs pages.
 */
import { supabase } from '@/integrations/supabase/client';

// ── Accept an application (assign provider, reject others) ──
export async function acceptApplication(applicationId: string, bookingId: string, providerId: string) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'accept-application',
      applicationId,
      bookingId,
      providerId,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);
}

// ── Reject a single application ──
export async function rejectApplication(applicationId: string) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: {
      action: 'reject-application',
      applicationId,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);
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
