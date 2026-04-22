/**
 * ─── SCHEDULE SERVICE ───
 * Handles recurring schedule mutations.
 * Used by CustomerSchedules and CustomerBookings pages.
 */
import { supabase } from '@/integrations/supabase/client';

// ── Toggle pause/resume on a schedule ──
// When pausing, also cancels all future posted bookings linked to it.
// When resuming, regenerates future visits from the existing recurring schedule rules.
export async function toggleSchedulePause(scheduleId: string, currentStatus: string) {
  const newStatus = currentStatus === 'active' ? 'paused' : 'active';

  const { error: scheduleError } = await supabase
    .from('recurring_schedules')
    .update({ status: newStatus })
    .eq('id', scheduleId);

  if (scheduleError) throw scheduleError;

  if (newStatus === 'paused') {
    const { error: bookingError } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('schedule_id', scheduleId)
      .eq('status', 'posted');

    if (bookingError) throw bookingError;
  }

  if (newStatus === 'active') {
    const { error: resumeError } = await supabase.rpc('generate_resumed_schedule_bookings', {
      _schedule_id: scheduleId,
    });

    if (resumeError) throw resumeError;
  }

  return newStatus;
}

// ── Cancel a schedule and all its future posted bookings ──
export async function cancelSchedule(scheduleId: string) {
  const { error: scheduleError } = await supabase
    .from('recurring_schedules')
    .update({ status: 'cancelled' })
    .eq('id', scheduleId);

  if (scheduleError) throw scheduleError;

  const { error: bookingError } = await supabase
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('schedule_id', scheduleId)
    .eq('status', 'posted');

  if (bookingError) throw bookingError;
}
