import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCustomerHome } from '@/hooks/use-queries';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, MapPin, ChevronRight, Plus, ArrowRight, Sparkles,
  CalendarDays, ClipboardList, MessageSquare, CreditCard, MapPinned, HelpCircle,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';

type Booking = Tables<'bookings'>;

interface BookingWithPkg extends Booking {
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string } | null;
}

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

  const statItems = [
    { value: totalCount, label: t('total_bookings' as any), icon: CalendarDays },
    { value: activeCount, label: t('active_now' as any), icon: ClipboardList },
    { value: postedCount, label: pt ? 'Publicados' : 'Posted', icon: MapPinned },
  ];

  const menuItems = [
    { icon: CalendarDays, label: t('bookings'), path: '/customer/bookings' },
    { icon: MessageSquare, label: t('chat'), path: '/customer/chat' },
    { icon: MapPinned, label: t('my_addresses'), path: '/customer/addresses' },
    { icon: CreditCard, label: t('payments'), path: '/customer/payments' },
    { icon: HelpCircle, label: pt ? 'Ajuda' : 'Help', path: '/customer/help' },
  ];

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={t('home')} />

      <div className="space-y-4 pt-2">
        {/* ── Hero Stats Card ── */}
        <div className="mx-5 rounded-3xl bg-foreground p-5 text-background">
          <p className="text-[11px] font-medium uppercase tracking-wider text-background/60 mb-3">
            {pt ? 'Visão geral' : 'Overview'}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {statItems.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className={cn("flex flex-col gap-1", i > 0 && "border-l border-background/10 pl-3")}>
                  <Icon className="h-4 w-4 text-background/50" strokeWidth={1.75} />
                  <span className="text-[26px] font-bold font-display tracking-tight leading-none mt-1">{stat.value}</span>
                  <span className="text-[10px] font-medium text-background/60 leading-tight">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Book Now CTA ── */}
        <div className="px-5">
          <button
            onClick={() => navigate('/customer/book')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-primary-foreground transition-all active:scale-[0.98] hover:opacity-95"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
            <span className="text-base font-bold font-display tracking-tight">{t('book_now')}</span>
          </button>
        </div>

        {/* ── Active Job Banner ── */}
        {activeBooking && (
          <div className="px-5">
            <button
              onClick={() => navigate(`/customer/active-job/${activeBooking.id}`)}
              className="w-full rounded-2xl bg-primary p-4 text-left text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="mb-1 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <p className="text-xs font-medium opacity-80">{t('active_booking' as any)}</p>
                  </div>
                  <p className="text-base font-bold">
                    {activeBooking.packages ? (pt ? activeBooking.packages.name_pt : activeBooking.packages.name_en) : ''}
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

        {/* ── Menu Grid ── */}
        <div className="px-5">
          <div className="rounded-2xl bg-card border border-border/60 overflow-hidden">
            {menuItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={cn(
                    "flex w-full items-center gap-4 px-4 py-3.5 transition-colors active:bg-muted/60",
                    idx !== menuItems.length - 1 && "border-b border-border/50"
                  )}
                >
                  <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-muted/60">
                    <Icon className="h-4 w-4 text-foreground/70" strokeWidth={1.75} />
                  </span>
                  <span className="flex-1 text-left text-[15px] font-semibold text-foreground font-display tracking-tight">
                    {item.label}
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
                </button>
              );
            })}
          </div>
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
            <div className="mx-5 rounded-2xl bg-background shadow-emboss-sm border border-border/20 p-8 text-center">
              <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
              <button onClick={() => navigate('/customer/book')} className="mt-2 text-sm font-medium text-primary">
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
                    className="flex w-full items-center gap-3 rounded-2xl bg-background shadow-emboss-sm border border-border/20 p-4 text-left transition-transform active:scale-[0.98]"
                    onClick={() => navigate(detailPath)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{pkgName}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(b.scheduled_date)}</span>
                        <Clock className="h-3 w-3 ml-1" />
                        <span>{formatTime12h(b.scheduled_time)}</span>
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

export default CustomerHome;
