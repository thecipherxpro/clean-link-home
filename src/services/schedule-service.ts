/**
 * ─── SCHEDULE SERVICE ───
 * Handles recurring schedule mutations.
 * Used by CustomerSchedules and CustomerBookings pages.
 */
import { supabase } from '@/integrations/supabase/client';

async function runScheduleWorkflow(action: 'toggle-schedule' | 'cancel-schedule', scheduleId: string, status?: string) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: {
      action,
      scheduleId,
      status,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

// ── Toggle pause/resume on a schedule ──
// When pausing, also cancels all future posted bookings linked to it.
// When resuming, regenerates future visits from the existing recurring schedule rules.
export async function toggleSchedulePause(scheduleId: string, currentStatus: string) {
  const nextStatus = currentStatus === 'active' ? 'paused' : 'active';
  await runScheduleWorkflow('toggle-schedule', scheduleId, currentStatus);
  return nextStatus;
}

// ── Cancel a schedule and all its future posted bookings ──
export async function cancelSchedule(scheduleId: string) {
  await runScheduleWorkflow('cancel-schedule', scheduleId);
}
