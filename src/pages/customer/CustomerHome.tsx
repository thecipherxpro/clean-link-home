import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCustomerHome } from '@/hooks/use-queries';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, ChevronRight, Plus, ArrowRight, Sparkles,
  CalendarDays, MessageSquare, CreditCard, MapPinned, HelpCircle,
  TrendingUp, CheckCircle2, FileClock,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

import { ACTIVE_STATUSES } from '@/lib/constants';
import { statusColor } from '@/lib/status-colors';

const CustomerHome = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';
  const { data } = useCustomerHome();
  const recent = data?.recent ?? [];
  const totalCount = data?.totalCount ?? 0;
  const activeCount = data?.activeCount ?? 0;
  const postedCount = data?.postedCount ?? 0;

  const activeBooking = recent.find((b) => (ACTIVE_STATUSES as readonly string[]).includes(b.status));

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined });
    } catch {
      return dateStr;
    }
  };

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return pt ? 'Bom dia' : 'Good morning';
    if (h < 18) return pt ? 'Boa tarde' : 'Good afternoon';
    return pt ? 'Boa noite' : 'Good evening';
  })();

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    '';

  const statItems = [
    { value: totalCount, label: t('total_bookings' as any), icon: TrendingUp },
    { value: activeCount, label: t('active_now' as any), icon: CheckCircle2 },
    { value: postedCount, label: pt ? 'Publicados' : 'Posted', icon: FileClock },
  ];

  const quickActions = [
    { icon: CalendarDays, label: t('bookings'), path: '/customer/bookings', tone: 'bg-primary/10 text-primary' },
    { icon: MessageSquare, label: t('chat'), path: '/customer/chat', tone: 'bg-blue-500/10 text-blue-600' },
    { icon: MapPinned, label: t('my_addresses'), path: '/customer/addresses', tone: 'bg-amber-500/10 text-amber-600' },
    { icon: CreditCard, label: t('payments'), path: '/customer/payments', tone: 'bg-emerald-500/10 text-emerald-600' },
  ];

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={t('home')} />

      <div className="space-y-5 pt-1">
        {/* ── Greeting + Hero Card ── */}
        <div className="px-5">
          <p className="text-[13px] text-muted-foreground">{greeting}{firstName ? ',' : ''}</p>
          <h1 className="text-[22px] font-bold font-display tracking-tight text-foreground leading-tight">
            {firstName || (pt ? 'Bem-vindo' : 'Welcome')} 👋
          </h1>
        </div>

        {/* ── Stat Chips Card (gradient) ── */}
        <div className="px-5">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-primary/80 p-5 text-primary-foreground shadow-[0_10px_30px_-12px_hsl(var(--primary)/0.5)]">
            {/* decorative blobs */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-white/5 blur-2xl" />

            <div className="relative flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider opacity-70">
                  {pt ? 'Visão geral' : 'Overview'}
                </p>
                <p className="mt-0.5 text-[15px] font-semibold opacity-95">
                  {pt ? 'Sua atividade' : 'Your activity'}
                </p>
              </div>
              <button
                onClick={() => navigate('/customer/book')}
                className="flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 hover:bg-white/25"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                {t('book_now')}
              </button>
            </div>

            <div className="relative grid grid-cols-3 gap-3">
              {statItems.map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={i}
                    className="rounded-2xl bg-white/12 backdrop-blur-sm border border-white/15 p-3"
                  >
                    <Icon className="h-4 w-4 opacity-80 mb-2" strokeWidth={2} />
                    <span className="block text-[22px] font-bold font-display tracking-tight leading-none">
                      {stat.value}
                    </span>
                    <span className="mt-1 block text-[10px] font-medium opacity-75 leading-tight">
                      {stat.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Active Job Banner ── */}
        {activeBooking && (
          <div className="px-5">
            <button
              onClick={() => navigate(`/customer/active-job/${activeBooking.id}`)}
              className="group w-full overflow-hidden rounded-2xl border border-border/60 bg-card p-4 text-left transition-all active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                    <Sparkles className="h-5 w-5 text-primary" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {t('active_booking' as any)}
                    </p>
                    <p className="truncate text-[15px] font-bold text-foreground font-display">
                      {activeBooking.packages ? (pt ? activeBooking.packages.name_pt : activeBooking.packages.name_en) : ''}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(activeBooking.scheduled_date)}</span>
                      <span className="opacity-40">•</span>
                      <Clock className="h-3 w-3" />
                      <span>{formatTime12h(activeBooking.scheduled_time)}</span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground/40 shrink-0 transition-transform group-active:translate-x-0.5" />
              </div>
            </button>
          </div>
        )}

        {/* ── Quick Actions Grid (2x2 tiles) ── */}
        <div className="px-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {pt ? 'Acesso rápido' : 'Quick access'}
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="flex flex-col items-start gap-3 rounded-2xl border border-border/60 bg-card p-4 text-left transition-all active:scale-[0.97] hover:border-border"
                >
                  <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl', item.tone)}>
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="text-[13px] font-semibold text-foreground font-display tracking-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Help row */}
          <button
            onClick={() => navigate('/customer/help')}
            className="mt-2.5 flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card p-3.5 transition-colors active:bg-muted/40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted/60">
              <HelpCircle className="h-4 w-4 text-foreground/70" strokeWidth={1.75} />
            </span>
            <span className="flex-1 text-left text-[14px] font-semibold text-foreground font-display tracking-tight">
              {pt ? 'Ajuda' : 'Help'}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
          </button>
        </div>

        {/* ── Recent Activity ── */}
        <div>
          <div className="mb-3 flex items-center justify-between px-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t('recent_bookings' as any)}
            </h3>
            {recent.length > 0 && (
              <button onClick={() => navigate('/customer/bookings')} className="flex items-center gap-1 text-xs font-medium text-primary">
                {t('see_all' as any)}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {recent.length === 0 ? (
            <div className="mx-5 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/60">
                <Calendar className="h-6 w-6 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium text-foreground">{t('no_bookings')}</p>
              <button
                onClick={() => navigate('/customer/book')}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('book_now')}
              </button>
            </div>
          ) : (
            <div className="px-5 space-y-2">
              {recent.slice(0, 4).map((b) => {
                const pkgName = b.packages ? (pt ? b.packages.name_pt : b.packages.name_en) : '';
                const isActive = (ACTIVE_STATUSES as readonly string[]).includes(b.status);
                const detailPath = isActive ? `/customer/active-job/${b.id}` : `/customer/booking/${b.id}`;

                return (
                  <button
                    key={b.id}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card p-3.5 text-left transition-all active:scale-[0.99] active:bg-muted/40"
                    onClick={() => navigate(detailPath)}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted/50">
                      <Calendar className="h-5 w-5 text-foreground/60" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-foreground font-display">{pkgName}</p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span>{formatDate(b.scheduled_date)}</span>
                        <span className="opacity-40">•</span>
                        <span>{formatTime12h(b.scheduled_time)}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-sm font-bold text-foreground font-display">€{b.total_price.toFixed(2)}</span>
                      <Badge className={`${statusColor(b.status)} border-0 text-[9px] font-medium`}>
                        {t(`status_${b.status}` as any)}
                      </Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="h-2" />
      </div>

      <BottomNav />
    </div>
  );
};

export default CustomerHome;
