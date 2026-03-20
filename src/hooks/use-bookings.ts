import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { BookingWithPkg } from '@/lib/booking-utils';
import type { BookingWithRelations } from '@/lib/booking-types';

const BOOKINGS_SELECT = '*, packages(name_en, name_pt), addresses(label, city)';
const BOOKINGS_FULL_SELECT = '*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)';

/** Customer home: recent bookings + counts */
export const useCustomerHomeBookings = (userId: string | undefined) =>
  useQuery({
    queryKey: ['bookings', 'customer-home', userId],
    queryFn: async () => {
      if (!userId) return { recent: [] as BookingWithPkg[], totalCount: 0, activeCount: 0 };
      const ACTIVE = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'] as const;
      const [recentRes, totalRes, activeRes] = await Promise.all([
        supabase.from('bookings').select(BOOKINGS_SELECT).eq('customer_id', userId).order('created_at', { ascending: false }).limit(6),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', userId),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', userId).in('status', ACTIVE),
      ]);
      return {
        recent: (recentRes.data as BookingWithPkg[]) || [],
        totalCount: totalRes.count || 0,
        activeCount: activeRes.count || 0,
      };
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Customer bookings page: all bookings with full relations */
export const useCustomerBookings = (userId: string | undefined) =>
  useQuery({
    queryKey: ['bookings', 'customer-all', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabase
        .from('bookings')
        .select(BOOKINGS_FULL_SELECT)
        .eq('customer_id', userId)
        .order('scheduled_date', { ascending: false });
      return (data as BookingWithRelations[]) || [];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Customer schedules */
export const useCustomerSchedules = (userId: string | undefined) =>
  useQuery({
    queryKey: ['schedules', 'customer', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabase
        .from('recurring_schedules')
        .select('*, packages(name_en, name_pt), addresses(label, city, street)')
        .eq('customer_id', userId)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Provider dashboard */
export const useProviderDashboard = (userId: string | undefined) =>
  useQuery({
    queryKey: ['bookings', 'provider-dashboard', userId],
    queryFn: async () => {
      if (!userId) return { todayCount: 0, earnings: 0, upcoming: [] as BookingWithPkg[] };
      const { format } = await import('date-fns');
      const today = format(new Date(), 'yyyy-MM-dd');
      const [todayRes, walletRes, upcomingRes] = await Promise.all([
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('provider_id', userId).eq('scheduled_date', today).in('status', ['accepted', 'in_progress']),
        supabase.from('wallets').select('balance').eq('user_id', userId).single(),
        supabase.from('bookings').select(BOOKINGS_SELECT).eq('provider_id', userId).in('status', ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress']).order('scheduled_date').limit(6),
      ]);
      return {
        todayCount: todayRes.count || 0,
        earnings: walletRes.data ? Number(walletRes.data.balance) : 0,
        upcoming: (upcomingRes.data as BookingWithPkg[]) || [],
      };
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Provider bookings: all provider bookings with full relations */
export const useProviderBookings = (userId: string | undefined) =>
  useQuery({
    queryKey: ['bookings', 'provider-all', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabase
        .from('bookings')
        .select(BOOKINGS_FULL_SELECT)
        .eq('provider_id', userId)
        .order('scheduled_date', { ascending: false });
      return (data as BookingWithRelations[]) || [];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Provider active bookings */
export const useProviderActiveBookings = (userId: string | undefined) =>
  useQuery({
    queryKey: ['bookings', 'provider-active', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabase
        .from('bookings')
        .select(BOOKINGS_FULL_SELECT)
        .eq('provider_id', userId)
        .in('status', ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'])
        .order('scheduled_date', { ascending: true });
      return (data as BookingWithRelations[]) || [];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Provider jobs (market + applications) */
export const useProviderJobs = (userId: string | undefined) =>
  useQuery({
    queryKey: ['bookings', 'provider-jobs', userId],
    queryFn: async () => {
      if (!userId) return { jobs: [], myApps: [], appliedIds: new Set<string>() };
      const JOBS_SELECT = '*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_time_minutes), recurring_schedules(frequency, start_date, end_date, preferred_day, preferred_time, discount_percent, status)';
      const [jobsRes, appsRes] = await Promise.all([
        supabase.from('bookings').select(JOBS_SELECT).eq('status', 'posted').order('created_at', { ascending: false }),
        supabase.from('job_applications').select('id, booking_id, status, message, created_at').eq('provider_id', userId).order('created_at', { ascending: false }),
      ]);
      const jobs = jobsRes.data || [];
      const apps = appsRes.data || [];
      const appliedIds = new Set(apps.map(a => a.booking_id));

      let myApps: any[] = [];
      if (apps.length > 0) {
        const bookingIds = apps.map(a => a.booking_id);
        const { data: bookingData } = await supabase.from('bookings').select(JOBS_SELECT).in('id', bookingIds);
        const bookingsMap = new Map((bookingData || []).map(b => [b.id, b]));
        myApps = apps.map(a => ({ ...a, booking: bookingsMap.get(a.booking_id) || null }));
      }

      return { jobs, myApps, appliedIds };
    },
    enabled: !!userId,
    staleTime: 30_000,
  });

/** Admin bookings */
export const useAdminBookings = (statusFilter: string) =>
  useQuery({
    queryKey: ['bookings', 'admin', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('bookings')
        .select('*, addresses(label, city), packages(name_en, name_pt)')
        .order('created_at', { ascending: false })
        .limit(100);
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as any);
      }
      const { data } = await query;
      return data || [];
    },
    staleTime: 30_000,
  });
