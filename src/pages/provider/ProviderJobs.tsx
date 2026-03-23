import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useProviderJobs } from '@/hooks/use-bookings';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import StickyTabBar from '@/components/StickyTabBar';
import SwipeableTabContent from '@/components/SwipeableTabContent';
import FeatureIntroScreen from '@/components/FeatureIntroScreen';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase, MapPin, Calendar, Clock, PawPrint, Home, Building2,
  Send, ChevronRight, Timer, ArrowUpDown, Repeat,
  BedDouble, ChevronDown, Search, Star, Shield, DollarSign,
} from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';
import { formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import jobMarketHero from '@/assets/job-market-intro.jpg';
import { formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

type Booking = Tables<'bookings'>;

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

type SortKey = 'newest' | 'price_high' | 'price_low';

const ProviderJobs = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const [tab, setTab] = useState('market');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [cityFilter, setCityFilter] = useState('');
  const [showSort, setShowSort] = useState(false);

  const { data: jobsData, isLoading: loading } = useProviderJobs(user?.id);
  const jobs = (jobsData?.jobs ?? []) as JobWithDetails[];
  const myApps = (jobsData?.myApps ?? []) as MyApplication[];
  const appliedIds = jobsData?.appliedIds ?? new Set<string>();

  const cities = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach(j => { if (j.addresses?.city) set.add(j.addresses.city); });
    return Array.from(set).sort();
  }, [jobs]);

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

  const filteredJobs = useMemo(() => {
    let list = jobs.filter(j => !j.schedule_id);
    if (cityFilter) list = list.filter(j => j.addresses?.city === cityFilter);
    switch (sortKey) {
      case 'price_high': list.sort((a, b) => Number(b.total_price) - Number(a.total_price)); break;
      case 'price_low': list.sort((a, b) => Number(a.total_price) - Number(b.total_price)); break;
      default: break;
    }
    return list;
  }, [jobs, sortKey, cityFilter]);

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

  const JOB_MARKET_FEATURES = [
    { icon: Search, textEn: 'Browse available cleaning jobs near you', textPt: 'Veja trabalhos de limpeza disponíveis perto de si' },
    { icon: DollarSign, textEn: 'See earnings upfront before applying', textPt: 'Veja os ganhos antes de se candidatar' },
    { icon: Star, textEn: 'Build your reputation with reviews & ratings', textPt: 'Construa sua reputação com avaliações' },
    { icon: Shield, textEn: 'Secure payments processed through the platform', textPt: 'Pagamentos seguros processados pela plataforma' },
  ];

  return (
    <FeatureIntroScreen
      featureKey="job_market"
      heroImage={jobMarketHero}
      heroAlt="Job market"
      titleEn="Job Market"
      titlePt="Mercado de Trabalhos"
      features={JOB_MARKET_FEATURES}
      ctaEn="Explore Jobs"
      ctaPt="Explorar Trabalhos"
      onBack={() => navigate(-1)}
    >
    <div className="min-h-screen pb-nav bg-background">
      <PortalHeader title={t('job_market')} showBack />
      <StickyTabBar tabs={tabs} activeTab={tab} onTabChange={setTab} />

      <SwipeableTabContent tabKeys={['market', 'recurring', 'applications']} activeTab={tab} onTabChange={setTab}>

      {/* ── Tab: Job Market ── */}
      {tab === 'market' && (
        <div className="px-5 pt-3">
          {/* Sort & Filter bar */}
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={() => setShowSort(!showSort)}
              className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-2 text-xs font-semibold text-foreground active:scale-[0.97] transition-transform"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {t(sortKey as any)}
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </button>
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
                  onTap={() => navigate(`/provider/job/${job.id}`)}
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
                const perVisit = totalPrice / groupBookings.length;
                const allApplied = groupBookings.every(b => appliedIds.has(b.id));
                const someApplied = groupBookings.some(b => appliedIds.has(b.id));
                const extras = Array.isArray(first.extras) ? first.extras : [];
                const freq = first.recurring_schedules?.frequency;
                const freqShort = freq === 'weekly' ? (pt ? 'Semanal' : 'Weekly')
                  : freq === 'biweekly' ? (pt ? 'Quinzenal' : 'Bi-weekly')
                  : (pt ? 'Mensal' : 'Monthly');

                return (
                  <div
                    key={scheduleId}
                    className="rounded-2xl border border-border bg-card overflow-hidden transition-all"
                  >
                    <button
                      onClick={() => navigate(`/provider/recurring-job/${scheduleId}`)}
                      className="w-full text-left p-4 transition-all active:bg-muted/50"
                    >
                      {/* Location */}
                      {first.addresses && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>{first.addresses.city}</span>
                          <span>·</span>
                          <span className="capitalize">{pt ? (first.addresses.property_type === 'house' ? 'Moradia' : 'Apartamento') : first.addresses.property_type}</span>
                        </div>
                      )}

                      {/* Badge + Package + Price */}
                      <div className="flex items-start justify-between mb-2.5">
                        <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                          <Badge className="bg-muted text-muted-foreground border-0 text-[10px] font-bold gap-1 rounded-full px-2.5 py-0.5 shrink-0">
                            <Repeat className="h-3 w-3" />
                            {groupBookings.length}× {freqShort}
                          </Badge>
                          <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <p className="text-lg font-black text-primary">€{totalPrice.toFixed(0)}</p>
                          <p className="text-[10px] text-muted-foreground">€{perVisit.toFixed(0)}/{pt ? 'cada' : 'each'}</p>
                        </div>
                      </div>

                      {/* Chips row */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                        {first.addresses && (
                          <Badge variant="outline" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5 gap-1">
                            <BedDouble className="h-3 w-3" />
                            {first.addresses.num_bedrooms === 0
                              ? (pt ? 'Estúdio' : 'Bachelor')
                              : `${first.addresses.num_bedrooms} ${pt ? 'Quartos' : 'Bedrooms'}`}
                          </Badge>
                        )}
                        {extras.length > 0 && (
                          <Badge variant="outline" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5">
                            + {extras.length} {extras.length === 1 ? 'extra' : 'extras'}
                          </Badge>
                        )}
                        <Badge variant="outline" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5 gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(first.total_time_minutes)}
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

                      {/* Date + Time */}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(first.scheduled_date)} → {formatDate(last.scheduled_date)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTime12h(first.scheduled_time)}
                        </span>
                      </div>
                    </button>

                    {/* Apply for Series button */}
                    {!allApplied && (
                      <div className="px-4 pb-4">
                        <button
                          onClick={() => navigate(`/provider/recurring-job/${scheduleId}`)}
                          className="w-full rounded-2xl bg-foreground text-background py-3.5 text-sm font-bold tracking-tight transition-all active:scale-[0.97]"
                        >
                          {pt ? 'Candidatar-se à Série' : 'Apply for Series'}
                        </button>
                      </div>
                    )}
                  </div>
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
                    onClick={() => b && navigate(`/provider/job/${b.id}`)}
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

      </SwipeableTabContent>
      <BottomNav />
    </div>
    </FeatureIntroScreen>
  );
};

/* ── Job Card ── */
interface JobCardProps {
  job: JobWithDetails;
  language: string;
  t: (key: any) => string;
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
      <div className="flex items-start justify-between mb-1">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{pkgName}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">#{job.id.slice(0, 8).toUpperCase()}</p>
        </div>
        <p className="text-lg font-bold text-primary shrink-0 ml-2">€{Number(job.total_price).toFixed(2)}</p>
      </div>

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

      {job.addresses && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          {job.addresses.property_type === 'house'
            ? <Home className="h-3.5 w-3.5" />
            : <Building2 className="h-3.5 w-3.5" />}
          <span>{t(job.addresses.property_type as any)}</span>
          <span className="text-border">·</span>
          <BedDouble className="h-3.5 w-3.5" />
          <span>{job.addresses.num_bedrooms === 0 ? t('bachelor') : `${job.addresses.num_bedrooms} ${t('beds')}`}</span>
          {job.addresses.has_pets && <PawPrint className="h-3.5 w-3.5 text-warning" />}
        </div>
      )}

      <div className="h-px bg-border mb-2.5" />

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

      <div className="flex justify-end mt-2">
        <ChevronRight className="h-4 w-4 text-muted-foreground/30" />
      </div>
    </button>
  );
};

export default ProviderJobs;
