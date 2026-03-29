/**
 * ─── SHARED REACT QUERY HOOKS ───
 * Single source of truth for all server-state queries.
 * Import from '@/hooks/use-queries'.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';
import type { BookingWithRelations } from '@/lib/booking-types';
import { ACTIVE_STATUSES } from '@/lib/constants';
import { format } from 'date-fns';

type Address = Tables<'addresses'>;
type PackageRow = Tables<'packages'>;
type ExtraRow = Tables<'extras'>;

// ─── Query Keys (central registry) ───
export const queryKeys = {
  customerBookings: (userId: string) => ['customer-bookings', userId] as const,
  customerSchedules: (userId: string) => ['customer-schedules', userId] as const,
  customerHome: (userId: string) => ['customer-home', userId] as const,
  customerAddresses: (userId: string) => ['customer-addresses', userId] as const,
  customerPayments: (userId: string) => ['customer-payments', userId] as const,
  bookingData: (userId: string) => ['booking-data', userId] as const,
  providerDashboard: (userId: string) => ['provider-dashboard', userId] as const,
  providerBookings: (userId: string) => ['provider-bookings', userId] as const,
  providerActiveBookings: (userId: string) => ['provider-active-bookings', userId] as const,
  providerJobs: (userId: string) => ['provider-jobs', userId] as const,
  providerWallet: (userId: string) => ['provider-wallet', userId] as const,
  providerProfile: (userId: string) => ['provider-profile', userId] as const,
  reviews: (providerId: string) => ['reviews', providerId] as const,
  adminUsers: ['admin-users'] as const,
  adminBookings: (statusFilter: string) => ['admin-bookings', statusFilter] as const,
  adminFinance: ['admin-finance'] as const,
  adminPricing: ['admin-pricing'] as const,
  adminDashboard: ['admin-dashboard'] as const,
  adminAnalytics: ['admin-analytics'] as const,
} as const;

// ─── Customer Hooks ───

export function useCustomerBookings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.customerBookings(user?.id ?? ''),
    queryFn: async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
        .eq('customer_id', user!.id)
        .order('scheduled_date', { ascending: false });
      return (data as BookingWithRelations[]) || [];
    },
    enabled: !!user,
  });
}

interface ScheduleWithRelations {
  id: string;
  frequency: string;
  status: string;
  preferred_time: string;
  preferred_day: number;
  start_date: string;
  end_date: string | null;
  total_price_per_visit: number;
  discount_percent: number;
  notes: string | null;
  extras: unknown;
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string; street: string } | null;
}

export type { ScheduleWithRelations };

export function useCustomerSchedules() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.customerSchedules(user?.id ?? ''),
    queryFn: async () => {
      const { data } = await supabase
        .from('recurring_schedules')
        .select('*, packages(name_en, name_pt), addresses(label, city, street)')
        .eq('customer_id', user!.id)
        .order('created_at', { ascending: false });
      return (data as ScheduleWithRelations[]) || [];
    },
    enabled: !!user,
  });
}

interface BookingWithPkg extends Tables<'bookings'> {
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string } | null;
}

export function useCustomerHome() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.customerHome(user?.id ?? ''),
    queryFn: async () => {
      const [recentRes, totalRes, activeRes, postedRes] = await Promise.all([
        supabase.from('bookings').select('*, packages(name_en, name_pt), addresses(label, city)').eq('customer_id', user!.id).order('created_at', { ascending: false }).limit(6),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', user!.id),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', user!.id).in('status', ACTIVE_STATUSES),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', user!.id).in('status', ['posted', 'applied']),
      ]);
      return {
        recent: (recentRes.data as BookingWithPkg[]) || [],
        totalCount: totalRes.count || 0,
        activeCount: activeRes.count || 0,
        postedCount: postedRes.count || 0,
      };
    },
    enabled: !!user,
  });
}

export function useCustomerAddresses() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.customerAddresses(user?.id ?? ''),
    queryFn: async () => {
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: true });
      return (data as Address[]) || [];
    },
    enabled: !!user,
  });
}

interface PaymentCard {
  id: string;
  brand: string;
  last_four: string;
  exp_month: number;
  exp_year: number;
  cardholder_name: string;
  is_default: boolean;
  created_at: string;
}

interface CustomerTxn {
  id: string;
  amount: number;
  status: 'succeeded' | 'failed' | 'pending' | 'refunded';
  description: string | null;
  failure_reason: string | null;
  created_at: string;
  booking_id: string | null;
}

export function useCustomerPayments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.customerPayments(user?.id ?? ''),
    queryFn: async () => {
      const [cardsRes, txnsRes] = await Promise.all([
        supabase.from('payment_cards').select('*').eq('user_id', user!.id).order('is_default', { ascending: false }).order('created_at', { ascending: false }),
        supabase.from('customer_transactions').select('*').eq('customer_id', user!.id).order('created_at', { ascending: false }).limit(50),
      ]);
      return {
        cards: (cardsRes.data as PaymentCard[]) || [],
        transactions: (txnsRes.data as CustomerTxn[]) || [],
      };
    },
    enabled: !!user,
  });
}

export function useBookingData() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.bookingData(user?.id ?? ''),
    queryFn: async () => {
      const [addrRes, pkgRes, extRes] = await Promise.all([
        supabase.from('addresses').select('*').eq('user_id', user!.id).order('created_at'),
        supabase.from('packages').select('*').eq('is_active', true),
        supabase.from('extras').select('*').eq('is_active', true),
      ]);
      return {
        addresses: (addrRes.data as Address[]) || [],
        packages: (pkgRes.data as PackageRow[]) || [],
        extras: (extRes.data as ExtraRow[]) || [],
      };
    },
    enabled: !!user,
  });
}

// ─── Provider Hooks ───

export function useProviderDashboard() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.providerDashboard(user?.id ?? ''),
    queryFn: async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const [todayRes, walletRes, upcomingRes, pendingRes] = await Promise.all([
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('provider_id', user!.id).eq('scheduled_date', today).in('status', ['accepted', 'in_progress']),
        supabase.from('wallets').select('balance').eq('user_id', user!.id).single(),
        supabase.from('bookings').select('*, packages(name_en, name_pt), addresses(label, city)').eq('provider_id', user!.id).in('status', ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress']).order('scheduled_date').limit(6),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }).eq('provider_id', user!.id).eq('status', 'pending'),
      ]);
      return {
        todayCount: todayRes.count || 0,
        earnings: walletRes.data ? Number(walletRes.data.balance) : 0,
        upcoming: (upcomingRes.data as BookingWithPkg[]) || [],
        pendingJobs: pendingRes.count || 0,
      };
    },
    enabled: !!user,
  });
}

export function useProviderBookings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.providerBookings(user?.id ?? ''),
    queryFn: async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
        .eq('provider_id', user!.id)
        .order('scheduled_date', { ascending: false });
      return (data as BookingWithRelations[]) || [];
    },
    enabled: !!user,
  });
}

export function useProviderActiveBookings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.providerActiveBookings(user?.id ?? ''),
    queryFn: async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
        .eq('provider_id', user!.id)
        .in('status', ACTIVE_STATUSES)
        .order('scheduled_date', { ascending: true });
      return (data as BookingWithRelations[]) || [];
    },
    enabled: !!user,
  });
}

interface Transaction {
  id: string;
  amount: number;
  type: 'earning' | 'withdrawal' | 'refund';
  description: string | null;
  created_at: string;
  booking_id: string | null;
}

interface Invoice {
  id: string;
  period_start: string;
  period_end: string;
  gross_amount: number;
  platform_fee: number;
  net_amount: number;
  jobs_count: number;
  status: 'pending' | 'paid' | 'cancelled';
  paid_at: string | null;
  created_at: string;
}

interface PayoutInfo {
  id: string;
  iban: string;
  legal_full_name: string;
  street: string;
  city: string;
  postal_code: string;
  country: string;
  date_of_birth: string;
}

export function useProviderWallet() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.providerWallet(user?.id ?? ''),
    queryFn: async () => {
      const [walletRes, completedRes, payoutRes, invoiceRes] = await Promise.all([
        supabase.from('wallets').select('id, balance').eq('user_id', user!.id).single(),
        supabase.from('bookings').select('total_price').eq('provider_id', user!.id).eq('status', 'completed'),
        supabase.from('provider_payout_info').select('*').eq('user_id', user!.id).single(),
        supabase.from('provider_invoices').select('*').eq('provider_id', user!.id).order('period_end', { ascending: false }).limit(20),
      ]);

      let transactions: Transaction[] = [];
      if (walletRes.data) {
        const { data: txns } = await supabase
          .from('transactions')
          .select('*')
          .eq('wallet_id', walletRes.data.id)
          .order('created_at', { ascending: false })
          .limit(50);
        transactions = (txns as Transaction[]) || [];
      }

      const completedData = completedRes.data || [];
      return {
        balance: walletRes.data ? Number(walletRes.data.balance) : 0,
        transactions,
        invoices: (invoiceRes.data as Invoice[]) || [],
        payoutInfo: payoutRes.data as PayoutInfo | null,
        completedCount: completedData.length,
        totalGrossEarned: completedData.reduce((s, b) => s + Number(b.total_price), 0),
      };
    },
    enabled: !!user,
  });
}

interface JobWithDetails extends Tables<'bookings'> {
  addresses?: {
    label: string; street: string; city: string; postal_code?: string;
    state_province?: string | null; country?: string | null;
    property_type: string; num_bedrooms: number; has_pets: boolean;
    pet_type?: string | null; pet_caged?: boolean | null;
    instructions?: string | null; contact_name?: string | null;
    contact_phone?: string | null; is_self?: boolean;
  } | null;
  packages?: { name_en: string; name_pt: string; base_time_minutes: number } | null;
  customer_profile?: { first_name: string; last_name: string; avatar_url: string | null; phone?: string | null } | null;
  recurring_schedules?: {
    frequency: string; start_date: string; end_date: string | null;
    preferred_day: number; preferred_time: string; discount_percent: number; status: string;
  } | null;
}

interface MyApplication {
  id: string;
  booking_id: string;
  status: string;
  message: string | null;
  created_at: string;
  booking?: JobWithDetails | null;
}

export type { JobWithDetails, MyApplication };

export function useProviderJobs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.providerJobs(user?.id ?? ''),
    queryFn: async () => {
      const [jobsRes, appsRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_time_minutes), recurring_schedules(frequency, start_date, end_date, preferred_day, preferred_time, discount_percent, status)')
          .eq('status', 'posted')
          .order('created_at', { ascending: false }),
        supabase
          .from('job_applications')
          .select('id, booking_id, status, message, created_at')
          .eq('provider_id', user!.id)
          .order('created_at', { ascending: false }),
      ]);

      const jobs = (jobsRes.data as JobWithDetails[]) || [];
      const apps = appsRes.data || [];
      const appliedIds = new Set(apps.map(a => a.booking_id));

      let myApps: MyApplication[] = [];
      if (apps.length > 0) {
        const bookingIds = apps.map(a => a.booking_id);
        const { data: bookingData } = await supabase
          .from('bookings')
          .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_time_minutes), recurring_schedules(frequency, start_date, end_date, preferred_day, preferred_time, discount_percent, status)')
          .in('id', bookingIds);

        const bookingsMap = new Map((bookingData || []).map(b => [b.id, b]));
        myApps = apps.map(a => ({ ...a, booking: (bookingsMap.get(a.booking_id) as JobWithDetails) || null }));
      }

      return { jobs, myApps, appliedIds };
    },
    enabled: !!user,
  });
}

// ─── Provider Profile ───
export function useProviderProfile(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.providerProfile(userId ?? ''),
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone, transport, ok_with_pets, years_experience, gender, language')
        .eq('user_id', userId!)
        .single();
      return data;
    },
    enabled: !!userId,
  });
}

// ─── Reviews ───
interface Review {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  customer_first_name: string;
}

export function useReviews(providerId: string, pt: boolean) {
  return useQuery({
    queryKey: queryKeys.reviews(providerId),
    queryFn: async () => {
      const { data: reviewData } = await supabase
        .from('reviews')
        .select('id, rating, comment, created_at, customer_id')
        .eq('provider_id', providerId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!reviewData || reviewData.length === 0) return [] as Review[];

      const customerIds = [...new Set(reviewData.map(r => r.customer_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, first_name')
        .in('user_id', customerIds);

      const nameMap = new Map((profiles || []).map(p => [p.user_id, p.first_name]));

      return reviewData.map(r => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        created_at: r.created_at,
        customer_first_name: nameMap.get(r.customer_id) || (pt ? 'Cliente' : 'Customer'),
      }));
    },
    enabled: !!providerId,
  });
}

// ─── Admin Hooks ───

interface UserWithRole {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  country: string | null;
  created_at: string;
  roles: string[];
}

export function useAdminUsers() {
  return useQuery({
    queryKey: queryKeys.adminUsers,
    queryFn: async () => {
      const [{ data: profiles }, { data: roles }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('user_roles').select('*'),
      ]);

      const roleMap: Record<string, string[]> = {};
      (roles || []).forEach(r => {
        if (!roleMap[r.user_id]) roleMap[r.user_id] = [];
        roleMap[r.user_id].push(r.role);
      });

      return (profiles || []).map(p => ({
        ...p,
        roles: roleMap[p.user_id] || [],
      })) as UserWithRole[];
    },
  });
}

interface BookingWithDetails extends Tables<'bookings'> {
  addresses?: { label: string; city: string } | null;
  packages?: { name_en: string; name_pt: string } | null;
}

export function useAdminBookings(statusFilter: string) {
  return useQuery({
    queryKey: queryKeys.adminBookings(statusFilter),
    queryFn: async () => {
      let query = supabase
        .from('bookings')
        .select('*, addresses(label, city), packages(name_en, name_pt)')
        .order('created_at', { ascending: false })
        .limit(100);

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as Tables<'bookings'>['status']);
      }

      const { data } = await query;
      return (data as BookingWithDetails[]) || [];
    },
  });
}

interface AdminFinanceData {
  customerTxns: Array<{ id: string; customer_id: string; amount: number; status: string; description: string | null; created_at: string }>;
  providerInvoices: Array<{ id: string; provider_id: string; period_start: string; period_end: string; gross_amount: number; platform_fee: number; net_amount: number; jobs_count: number; status: string }>;
  stats: { totalRevenue: number; platformFees: number; providerPayouts: number; completedBookings: number; pendingPayouts: number };
}

export function useAdminFinance() {
  return useQuery({
    queryKey: queryKeys.adminFinance,
    queryFn: async (): Promise<AdminFinanceData> => {
      const { calcPlatformFee, calcProviderEarnings } = await import('@/lib/earnings');
      const [txnRes, invRes, bookingsRes] = await Promise.all([
        supabase.from('customer_transactions').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('provider_invoices').select('*').order('period_end', { ascending: false }).limit(50),
        supabase.from('bookings').select('total_price, status'),
      ]);

      const customerTxns = txnRes.data || [];
      const providerInvoices = invRes.data || [];
      const completed = (bookingsRes.data || []).filter(b => b.status === 'completed');
      const totalRevenue = completed.reduce((s, b) => s + Number(b.total_price), 0);

      return {
        customerTxns: customerTxns as AdminFinanceData['customerTxns'],
        providerInvoices: providerInvoices as AdminFinanceData['providerInvoices'],
        stats: {
          totalRevenue,
          platformFees: calcPlatformFee(totalRevenue),
          providerPayouts: calcProviderEarnings(totalRevenue),
          completedBookings: completed.length,
          pendingPayouts: providerInvoices
            .filter((i: { status: string }) => i.status === 'pending')
            .reduce((s: number, i: { net_amount: number }) => s + Number(i.net_amount), 0),
        },
      };
    },
  });
}

export function useAdminPricing() {
  return useQuery({
    queryKey: queryKeys.adminPricing,
    queryFn: async () => {
      const [pkgRes, extRes] = await Promise.all([
        supabase.from('packages').select('*').order('country').order('package_type'),
        supabase.from('extras').select('*').order('country').order('name_en'),
      ]);
      return {
        packages: (pkgRes.data as PackageRow[]) || [],
      extras: (extRes.data as ExtraRow[]) || [],
      };
    },
  });
}

// ─── Admin Dashboard ───
export function useAdminDashboard() {
  return useQuery({
    queryKey: queryKeys.adminDashboard,
    queryFn: async () => {
      const [profilesRes, bookingsRes, rolesRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('bookings').select('id, total_price'),
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'provider'),
      ]);

      const revenue = (bookingsRes.data || []).reduce((sum, b) => sum + Number(b.total_price), 0);

      return {
        users: profilesRes.count || 0,
        bookings: bookingsRes.data?.length || 0,
        providers: rolesRes.count || 0,
        revenue,
      };
    },
  });
}

// ─── Admin Analytics ───
interface StatusDataPoint {
  name: string;
  value: number;
}

interface RevenueDataPoint {
  date: string;
  revenue: number;
}

export function useAdminAnalytics() {
  return useQuery({
    queryKey: queryKeys.adminAnalytics,
    queryFn: async () => {
      const { data: bookings } = await supabase.from('bookings').select('status, total_price, scheduled_date');

      const statusCounts: Record<string, number> = {};
      const revByDate: Record<string, number> = {};

      (bookings || []).forEach(b => {
        statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
        if (b.scheduled_date) {
          revByDate[b.scheduled_date] = (revByDate[b.scheduled_date] || 0) + Number(b.total_price);
        }
      });

      const statusData: StatusDataPoint[] = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
      const revenueData: RevenueDataPoint[] = Object.entries(revByDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-30)
        .map(([date, revenue]) => ({ date, revenue }));

      return { statusData, revenueData };
    },
  });
}

export type { StatusDataPoint, RevenueDataPoint };
