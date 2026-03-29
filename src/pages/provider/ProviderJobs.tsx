import { useState, useMemo, useCallback } from 'react';
import type { TranslateFn } from '@/lib/booking-types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useProviderJobs as useProviderJobsQuery, queryKeys } from '@/hooks/use-queries';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import StickyTabBar from '@/components/StickyTabBar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Textarea } from '@/components/ui/textarea';
import JobDetailSheet from '@/components/JobDetailSheet';
import RecurringJobDetailSheet from '@/components/RecurringJobDetailSheet';
import { useToast } from '@/hooks/use-toast';
import {
  Briefcase, MapPin, Calendar, Clock, PawPrint, Home, Building2,
  Send, ChevronRight, Timer, ArrowUpDown, Repeat, Search,
  BedDouble, ChevronDown,
} from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';
import { formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

type Booking = Tables<'bookings'>;

interface CustomerProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone?: string | null;
}

interface JobWithDetails extends Booking {
  addresses?: {
    label: string; street: string; city: string; postal_code?: string;
    state_province?: string | null; country?: string | null;
    property_type: string; num_bedrooms: number; has_pets: boolean;
    pet_type?: string | null; pet_caged?: boolean | null;
    instructions?: string | null; contact_name?: string | null;
    contact_phone?: string | null; is_self?: boolean;
  } | null;
  packages?: { name_en: string; name_pt: string; base_time_minutes: number } | null;
  customer_profile?: CustomerProfile | null;
  recurring_schedules?: {
    frequency: string;
    start_date: string;
    end_date: string | null;
    preferred_day: number;
    preferred_time: string;
    discount_percent: number;
    status: string;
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

type SortKey = 'newest' | 'price_high' | 'price_low';

const ProviderJobs = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const pt = language === 'pt';

  const queryClient = useQueryClient();
  const { data: jobsData, isLoading: loading } = useProviderJobsQuery();
  const jobs = jobsData?.jobs ?? [];
  const myApps = jobsData?.myApps ?? [];
  const appliedIds = jobsData?.appliedIds ?? new Set<string>();

  const [tab, setTab] = useState('market');
  const [selectedJob, setSelectedJob] = useState<JobWithDetails | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [applySheetOpen, setApplySheetOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [cityFilter, setCityFilter] = useState('');
  const [showSort, setShowSort] = useState(false);
  const [recurringDetailOpen, setRecurringDetailOpen] = useState(false);
  const [selectedRecurringGroup, setSelectedRecurringGroup] = useState<JobWithDetails[]>([]);

  const fetchJobs = useCallback(async () => {
    if (!user) return;

    const [jobsRes, appsRes] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_time_minutes), recurring_schedules(frequency, start_date, end_date, preferred_day, preferred_time, discount_percent, status)')
        .eq('status', 'posted')
        .order('created_at', { ascending: false }),
      supabase
        .from('job_applications')
        .select('id, booking_id, status, message, created_at')
        .eq('provider_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    setJobs((jobsRes.data as JobWithDetails[]) || []);
    const apps = appsRes.data || [];
    setAppliedIds(new Set(apps.map(a => a.booking_id)));

    // Fetch booking details for my applications
    if (apps.length > 0) {
      const bookingIds = apps.map(a => a.booking_id);
      const { data: bookingData } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_time_minutes), recurring_schedules(frequency, start_date, end_date, preferred_day, preferred_time, discount_percent, status)')
        .in('id', bookingIds);

      const bookingsMap = new Map((bookingData || []).map(b => [b.id, b]));
      setMyApps(apps.map(a => ({ ...a, booking: (bookingsMap.get(a.booking_id) as JobWithDetails) || null })));
    } else {
      setMyApps([]);
    }

    setLoading(false);
  }, [user]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);
  useRegisterRefresh(fetchJobs);

  // Derived: unique cities for filter
  const cities = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach(j => { if (j.addresses?.city) set.add(j.addresses.city); });
    return Array.from(set).sort();
  }, [jobs]);

  // Group recurring jobs by schedule_id
  const recurringGroups = useMemo(() => {
    const groups: Record<string, JobWithDetails[]> = {};
    jobs.forEach(j => {
      if (j.schedule_id) {
        if (!groups[j.schedule_id]) groups[j.schedule_id] = [];
        groups[j.schedule_id].push(j);
      }
    });
    Object.values(groups).forEach(arr => arr.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)));
    return groups;
  }, [jobs]);
  const recurringGroupEntries = Object.entries(recurringGroups);

  // Sorted & filtered jobs (exclude recurring from main market)
  const filteredJobs = useMemo(() => {
    let list = jobs.filter(j => !j.schedule_id);
    if (cityFilter) list = list.filter(j => j.addresses?.city === cityFilter);
    switch (sortKey) {
      case 'price_high': list.sort((a, b) => Number(b.total_price) - Number(a.total_price)); break;
      case 'price_low': list.sort((a, b) => Number(a.total_price) - Number(b.total_price)); break;
      default: break; // already sorted by newest
    }
    return list;
  }, [jobs, sortKey, cityFilter]);

  const handleApply = async () => {
    if (!user || !selectedJob) return;
    setApplying(true);
    const { error } = await supabase.from('job_applications').insert({
      booking_id: selectedJob.id,
      provider_id: user.id,
      message: message.trim() || null,
    });
    setApplying(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('application_sent') });
      setApplySheetOpen(false);
      setDetailOpen(false);
      setMessage('');
      fetchJobs();
    }
  };

  const openJobDetail = async (job: JobWithDetails) => {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('first_name, last_name, avatar_url, phone')
      .eq('user_id', job.customer_id)
      .single();
    setSelectedJob({ ...job, customer_profile: profileData || null });
    setDetailOpen(true);
  };

  const openApplySheet = () => {
    setDetailOpen(false);
    setRecurringDetailOpen(false);
    setMessage('');
    setTimeout(() => setApplySheetOpen(true), 300);
  };

  const openRecurringDetail = async (groupBookings: JobWithDetails[]) => {
    const first = groupBookings[0];
    const { data: profileData } = await supabase
      .from('profiles')
      .select('first_name, last_name, avatar_url, phone')
      .eq('user_id', first.customer_id)
      .single();
    const enriched = groupBookings.map(b => ({ ...b, customer_profile: profileData || null }));
    setSelectedRecurringGroup(enriched);
    setSelectedJob(enriched[0]);
    setRecurringDetailOpen(true);
  };

  const tabs = [
    { key: 'market', label: t('job_market'), icon: <Briefcase className="h-4 w-4" /> },
    { key: 'recurring', label: pt ? 'Recorrentes' : 'Recurring', icon: <Repeat className="h-4 w-4" /> },
    { key: 'applications', label: t('my_applications'), icon: <Send className="h-4 w-4" /> },
  ];

  const formatDate = (dateStr: string) => {
    try { return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined }); }
    catch { return dateStr; }
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const getFrequencyLabel = (freq: string) => {
    switch (freq) {
      case 'weekly': return t('weekly');
      case 'biweekly': return t('biweekly');
      case 'monthly': return t('monthly');
      default: return freq;
    }
  };

  const appStatusStyle = (status: string) => {
    switch (status) {
      case 'accepted': return 'bg-primary/10 text-primary';
      case 'rejected': return 'bg-destructive/10 text-destructive';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="min-h-screen pb-nav bg-background">
      <PortalHeader title={t('job_market')} showBack />
      <StickyTabBar tabs={tabs} activeTab={tab} onTabChange={setTab} />

      {/* ── Tab: Job Market ── */}
      {tab === 'market' && (
        <div className="px-5 pt-3">
          {/* Sort & Filter bar */}
          <div className="flex items-center gap-2 mb-3">
            {/* Sort */}
            <button
              onClick={() => setShowSort(!showSort)}
              className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-2 text-xs font-semibold text-foreground active:scale-[0.97] transition-transform"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {t(sortKey as any)}
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </button>

            {/* City filter */}
            {cities.length > 1 && (
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="rounded-full bg-muted px-3 py-2 text-xs font-semibold text-foreground border-0 outline-none appearance-none"
              >
                <option value="">{t('all_cities')}</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            )}

            <span className="ml-auto text-xs text-muted-foreground">
              {filteredJobs.length} {pt ? 'trabalhos' : 'jobs'}
            </span>
          </div>

          {/* Sort options dropdown */}
          {showSort && (
            <div className="mb-3 rounded-2xl bg-card border border-border overflow-hidden">
              {(['newest', 'price_high', 'price_low'] as SortKey[]).map(key => (
                <button
                  key={key}
                  onClick={() => { setSortKey(key); setShowSort(false); }}
                  className={`w-full px-4 py-3 text-left text-sm font-medium transition-colors ${sortKey === key ? 'bg-primary/10 text-primary font-bold' : 'text-foreground'}`}
                >
                  {t(key as any)}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-36 rounded-2xl bg-muted animate-pulse" />)}
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Briefcase className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{t('no_jobs')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredJobs.map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  language={language}
                  t={t}
                  applied={appliedIds.has(job.id)}
                  onTap={() => openJobDetail(job)}
                  formatDate={formatDate}
                  formatDuration={formatDuration}
                  getFrequencyLabel={getFrequencyLabel}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Recurring ── */}
      {tab === 'recurring' && (
        <div className="px-5 pt-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-36 rounded-2xl bg-muted animate-pulse" />)}
            </div>
          ) : recurringGroupEntries.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Repeat className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{pt ? 'Sem trabalhos recorrentes' : 'No recurring jobs'}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recurringGroupEntries.map(([scheduleId, groupBookings]) => {
                const first = groupBookings[0];
                const last = groupBookings[groupBookings.length - 1];
                const pkgName = first.packages ? (language === 'pt' ? first.packages.name_pt : first.packages.name_en) : '';
                const totalPrice = groupBookings.reduce((sum, b) => sum + Number(b.total_price), 0);
                const allApplied = groupBookings.every(b => appliedIds.has(b.id));
                const someApplied = groupBookings.some(b => appliedIds.has(b.id));

                return (
                  <button
                    key={scheduleId}
                    onClick={() => openRecurringDetail(groupBookings)}
                    className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                  >
                    <div className="flex items-start justify-between mb-1">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{pkgName}</p>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <p className="text-lg font-bold text-primary">€{totalPrice.toFixed(2)}</p>
                        <p className="text-[10px] text-muted-foreground">{pt ? 'total' : 'total'}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                      <Badge className="bg-accent text-accent-foreground border-0 text-[10px] font-bold gap-1 rounded-full px-2.5 py-0.5">
                        <Repeat className="h-3 w-3" />
                        {first.recurring_schedules?.frequency ? getFrequencyLabel(first.recurring_schedules.frequency) : (pt ? 'Recorrente' : 'Recurring')}
                      </Badge>
                      <Badge className="bg-muted text-muted-foreground border-0 text-[10px] font-bold rounded-full px-2.5 py-0.5">
                        {groupBookings.length} {pt ? 'visitas' : 'visits'}
                      </Badge>
                      {allApplied && (
                        <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold rounded-full px-2.5 py-0.5">
                          {t('status_applied')}
                        </Badge>
                      )}
                      {someApplied && !allApplied && (
                        <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold rounded-full px-2.5 py-0.5">
                          {pt ? 'Parcial' : 'Partial'}
                        </Badge>
                      )}
                    </div>

                    {first.addresses && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                        {first.addresses.property_type === 'house'
                          ? <Home className="h-3.5 w-3.5" />
                          : <Building2 className="h-3.5 w-3.5" />
                        }
                        <span>{t(first.addresses.property_type as any)}</span>
                        <span className="text-border">·</span>
                        <BedDouble className="h-3.5 w-3.5" />
                        <span>{first.addresses.num_bedrooms === 0 ? t('bachelor') : `${first.addresses.num_bedrooms} ${t('beds')}`}</span>
                        {first.addresses.has_pets && <PawPrint className="h-3.5 w-3.5 text-warning" />}
                      </div>
                    )}

                    <div className="h-px bg-border mb-2.5" />

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary/60" />
                        {formatDate(first.scheduled_date)} → {formatDate(last.scheduled_date)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-primary/60" />
                        {formatTime12h(first.scheduled_time)}
                      </span>
                      {first.addresses && (
                        <span className="flex items-center gap-1.5 ml-auto truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                          {first.addresses.city}
                        </span>
                      )}
                    </div>

                    <div className="flex justify-end mt-2">
                      <ChevronRight className="h-4 w-4 text-muted-foreground/30" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'applications' && (
        <div className="px-5 pt-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />)}
            </div>
          ) : myApps.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Send className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{t('no_applications_sent')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myApps.map(app => {
                const b = app.booking;
                const pkgName = b?.packages ? (pt ? b.packages.name_pt : b.packages.name_en) : '';
                return (
                  <button
                    key={app.id}
                    onClick={() => b && openJobDetail(b)}
                    className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                  >
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{pkgName || '—'}</p>
                        {b?.addresses && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3" /> {b.addresses.city}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge className={`${appStatusStyle(app.status)} border-0 text-[10px] font-bold`}>
                          {t(app.status as any)}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                      </div>
                    </div>

                    {b && (
                      <>
                        <div className="my-2.5 h-px bg-border" />
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-primary/60" />
                            {formatDate(b.scheduled_date)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-primary/60" />
                            {formatTime12h(b.scheduled_time)}
                          </span>
                          <span className="ml-auto font-bold text-foreground">€{Number(b.total_price).toFixed(2)}</span>
                        </div>
                      </>
                    )}

                    <p className="mt-2 text-[10px] text-muted-foreground">
                      {t('applied_on')}: {format(parseISO(app.created_at), 'MMM d, h:mm a', { locale: pt ? ptLocale : undefined })}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <JobDetailSheet
        job={selectedJob}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        applied={selectedJob ? appliedIds.has(selectedJob.id) : false}
        isAccepted={false}
        onApply={openApplySheet}
      />

      <RecurringJobDetailSheet
        bookings={selectedRecurringGroup}
        open={recurringDetailOpen}
        onOpenChange={setRecurringDetailOpen}
        appliedIds={appliedIds}
        onApply={openApplySheet}
      />

      <MobileSheet open={applySheetOpen} onOpenChange={setApplySheetOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>{t('apply_for_job')}</MobileSheetTitle>
          </MobileSheetHeader>
          <MobileSheetBody>
            <p className="text-sm text-muted-foreground mb-3">{t('application_message')} ({t('optional')})</p>
            <Textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={t('message_placeholder')}
              maxLength={500}
              rows={4}
              className="rounded-xl"
            />
          </MobileSheetBody>
          <MobileSheetFooter>
            <Button onClick={handleApply} disabled={applying} className="w-full rounded-xl gap-2">
              <Send className="h-4 w-4" />
              {applying ? t('loading') : t('apply_for_job')}
            </Button>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>

      <BottomNav />
    </div>
  );
};

/* ── Enhanced Job Card ── */
interface JobCardProps {
  job: JobWithDetails;
  language: string;
  t: TranslateFn;
  applied: boolean;
  onTap: () => void;
  formatDate: (d: string) => string;
  formatDuration: (m: number) => string;
  getFrequencyLabel: (f: string) => string;
}

const JobCard = ({ job, language, t, applied, onTap, formatDate, formatDuration, getFrequencyLabel }: JobCardProps) => {
  const pkgName = job.packages ? (language === 'pt' ? job.packages.name_pt : job.packages.name_en) : '';
  const isRecurring = !!job.recurring_schedules?.frequency;

  return (
    <button
      onClick={onTap}
      className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
    >
      {/* Header: Package + Price */}
      <div className="flex items-start justify-between mb-1">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{pkgName}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">#{job.id.slice(0, 8).toUpperCase()}</p>
        </div>
        <p className="text-lg font-bold text-primary shrink-0 ml-2">€{Number(job.total_price).toFixed(2)}</p>
      </div>

      {/* Badges row */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
        {isRecurring && (
          <Badge className="bg-accent text-accent-foreground border-0 text-[10px] font-bold gap-1 rounded-full px-2.5 py-0.5">
            <Repeat className="h-3 w-3" />
            {getFrequencyLabel(job.recurring_schedules!.frequency)}
          </Badge>
        )}
        {applied && (
          <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold rounded-full px-2.5 py-0.5">
            {t('status_applied')}
          </Badge>
        )}
      </div>

      {/* Property info row */}
      {job.addresses && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          {job.addresses.property_type === 'house'
            ? <Home className="h-3.5 w-3.5" />
            : <Building2 className="h-3.5 w-3.5" />
          }
          <span>{t(job.addresses.property_type as any)}</span>
          <span className="text-border">·</span>
          <BedDouble className="h-3.5 w-3.5" />
          <span>{job.addresses.num_bedrooms === 0 ? t('bachelor') : `${job.addresses.num_bedrooms} ${t('beds')}`}</span>
          {job.addresses.has_pets && <PawPrint className="h-3.5 w-3.5 text-warning" />}
        </div>
      )}

      <div className="h-px bg-border mb-2.5" />

      {/* Schedule info */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-primary/60" />
          {formatDate(job.scheduled_date)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-primary/60" />
          {formatTime12h(job.scheduled_time)}
        </span>
        <span className="flex items-center gap-1.5">
          <Timer className="h-3.5 w-3.5 text-primary/60" />
          {formatDuration(job.total_time_minutes)}
        </span>
        {job.addresses && (
          <span className="flex items-center gap-1.5 ml-auto truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/60" />
            {job.addresses.city}
          </span>
        )}
      </div>

      {/* Chevron */}
      <div className="flex justify-end mt-2">
        <ChevronRight className="h-4 w-4 text-muted-foreground/30" />
      </div>
    </button>
  );
};

export default ProviderJobs;
