/**
 * ─── SCHEDULE SERVICE ───
 * Handles recurring schedule mutations.
 * Used by CustomerSchedules and CustomerBookings pages.
 */
import { supabase } from '@/integrations/supabase/client';

// ── Toggle pause/resume on a schedule ──
// When pausing, also cancels all future posted bookings linked to it.
export async function toggleSchedulePause(scheduleId: string, currentStatus: string) {
  const newStatus = currentStatus === 'active' ? 'paused' : 'active';
  await supabase.from('recurring_schedules').update({ status: newStatus }).eq('id', scheduleId);

  if (newStatus === 'paused') {
    await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('schedule_id', scheduleId)
      .eq('status', 'posted');
  }

  return newStatus;
}

// ── Cancel a schedule and all its future posted bookings ──
export async function cancelSchedule(scheduleId: string) {
  await supabase.from('recurring_schedules').update({ status: 'cancelled' }).eq('id', scheduleId);
  await supabase
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('schedule_id', scheduleId)
    .eq('status', 'posted');
}
