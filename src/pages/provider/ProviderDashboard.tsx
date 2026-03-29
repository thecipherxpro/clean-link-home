import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useProviderDashboard } from '@/hooks/use-queries';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, MapPin, ChevronRight, Sparkles, ArrowRight,
  Briefcase, Wallet, Search, CalendarDays, MessageSquare, HelpCircle,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

import { ACTIVE_STATUSES } from '@/lib/constants';

import { statusColor } from '@/lib/status-colors';

const ProviderDashboard = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const { data } = useProviderDashboard();
  const todayCount = data?.todayCount ?? 0;
  const earnings = data?.earnings ?? 0;
  const upcoming = data?.upcoming ?? [];
  const pendingJobs = data?.pendingJobs ?? 0;

  const activeBooking = upcoming.find((b) => (ACTIVE_STATUSES as readonly string[]).includes(b.status));

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined });
    } catch {
      return dateStr;
    }
  };

  const statItems = [
    { value: todayCount, label: t('todays_jobs'), icon: Briefcase },
    { value: pendingJobs, label: pt ? 'Pendentes' : 'Pending', icon: Clock },
    { value: `€${earnings.toFixed(0)}`, label: t('my_earnings'), icon: Wallet },
  ];

  const menuItems = [
    { icon: Search, label: t('jobs'), path: '/provider/jobs' },
    { icon: CalendarDays, label: t('bookings'), path: '/provider/bookings' },
    { icon: MessageSquare, label: t('chat'), path: '/provider/chat' },
    { icon: Wallet, label: t('wallet'), path: '/provider/wallet' },
    { icon: HelpCircle, label: pt ? 'Ajuda' : 'Help', path: '/provider/help' },
  ];

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={t('dashboard')} />

      <div className="space-y-5 pt-2">
        {/* ── Stats Row (Embossed) ── */}
        <div className="mx-5 rounded-2xl bg-background shadow-emboss border border-border/20 p-5">
          <div className="grid grid-cols-3 gap-3">
            {statItems.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <span className="flex items-center justify-center w-10 h-10 rounded-full bg-background shadow-emboss-circle border border-border/20">
                    <Icon className="h-4.5 w-4.5 text-muted-foreground" strokeWidth={1.5} />
                  </span>
                  <span className="text-2xl font-bold text-foreground font-display tracking-tight">{stat.value}</span>
                  <span className="text-[10px] font-medium text-muted-foreground text-center leading-tight">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Find Jobs CTA (Embossed) ── */}
        <div className="px-5">
          <button
            onClick={() => navigate('/provider/jobs')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-foreground py-4 text-background shadow-emboss transition-all active:shadow-emboss-pressed active:scale-[0.98]"
          >
            <Search className="h-5 w-5" strokeWidth={2.5} />
            <span className="text-base font-bold font-display tracking-tight">{t('jobs')}</span>
          </button>
        </div>

        {/* ── Active Job Banner ── */}
        {activeBooking && (
          <div className="px-5">
            <button
              onClick={() => navigate(`/provider/active-job/${activeBooking.id}`)}
              className="w-full rounded-2xl bg-primary p-4 text-left text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="mb-1 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <p className="text-xs font-medium opacity-80">{t('active_booking' as any)}</p>
                  </div>
                  <p className="text-base font-bold">
                    {activeBooking.packages ? pt ? activeBooking.packages.name_pt : activeBooking.packages.name_en : ''}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs opacity-80">
                    <Calendar className="h-3 w-3" />
                    <span>{formatDate(activeBooking.scheduled_date)}</span>
                    <Clock className="ml-1 h-3 w-3" />
                    <span>{formatTime12h(activeBooking.scheduled_time)}</span>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Badge className="border-0 bg-primary-foreground/20 text-[10px] text-primary-foreground">
                    {t(`status_${activeBooking.status}` as any)}
                  </Badge>
                  <ChevronRight className="h-5 w-5 opacity-60" />
                </div>
              </div>
            </button>
          </div>
        )}

        {/* ── Menu List (Embossed) ── */}
        <div className="px-5 space-y-2.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex w-full items-center gap-4 rounded-2xl bg-background shadow-emboss-sm border border-border/20 p-4 transition-all active:shadow-emboss-pressed active:scale-[0.98]"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-background shadow-emboss-circle border border-border/20">
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                </span>
                <span className="flex-1 text-left text-[15px] font-semibold text-foreground font-display tracking-tight">
                  {item.label}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
              </button>
            );
          })}
        </div>

        {/* ── Upcoming Bookings ── */}
        <div>
          <div className="mb-3 flex items-center justify-between px-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t('upcoming_bookings')}
            </h3>
            {upcoming.length > 0 && (
              <button onClick={() => navigate('/provider/bookings')} className="flex items-center gap-1 text-xs font-medium text-primary">
                {t('see_all' as any)}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {upcoming.length === 0 ? (
            <div className="mx-5 rounded-2xl bg-background shadow-emboss-sm border border-border/20 p-8 text-center">
              <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
            </div>
          ) : (
            <div className="px-5 space-y-2">
              {upcoming.slice(0, 4).map((b) => {
                const pkgName = b.packages ? pt ? b.packages.name_pt : b.packages.name_en : '';
                return (
                  <button
                    key={b.id}
                    onClick={() => navigate(`/provider/active-job/${b.id}`)}
                    className="flex w-full items-center gap-3 rounded-2xl bg-background shadow-emboss-sm border border-border/20 p-4 text-left transition-all active:shadow-emboss-pressed active:scale-[0.98]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{pkgName}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(b.scheduled_date)}</span>
                        <Clock className="h-3 w-3 ml-1" />
                        <span>{formatTime12h(b.scheduled_time)}</span>
                        {b.addresses && (
                          <>
                            <MapPin className="h-3 w-3 ml-1" />
                            <span className="truncate">{b.addresses.city}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge className={`${statusColor(b.status)} border-0 text-[9px] font-medium`}>
                        {t(`status_${b.status}` as any)}
                      </Badge>
                      <span className="text-sm font-bold text-foreground">€{b.total_price.toFixed(2)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default ProviderDashboard;
