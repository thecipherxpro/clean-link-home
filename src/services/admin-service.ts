/**
 * ─── ADMIN SERVICE ───
 * Admin-specific database operations (pricing updates, etc.).
 */
import { supabase } from '@/integrations/supabase/client';

// ── Update package pricing ──
export async function updatePackagePrice(packageId: string, basePrice: number, baseTimeMinutes: number) {
  return supabase
    .from('packages')
    .update({ base_price: basePrice, base_time_minutes: baseTimeMinutes })
    .eq('id', packageId);
}

// ── Update extra pricing ──
export async function updateExtraPrice(extraId: string, price: number, timeMinutes: number) {
  return supabase
    .from('extras')
    .update({ price, time_minutes: timeMinutes })
    .eq('id', extraId);
}
