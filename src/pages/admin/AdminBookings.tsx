import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, Clock, MapPin } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type Booking = Tables<'bookings'>;

interface BookingWithDetails extends Booking {
  addresses?: { label: string; city: string } | null;
  packages?: { name_en: string; name_pt: string } | null;
}

const statusColor: Record<string, string> = {
  posted: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  applied: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  accepted: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  in_progress: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  completed: 'bg-muted text-muted-foreground',
  cancelled: 'bg-destructive/10 text-destructive',
};

const AdminBookings = () => {
  const { t, language } = useLanguage();
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    const load = async () => {
      let query = supabase
        .from('bookings')
        .select('*, addresses(label, city), packages(name_en, name_pt)')
        .order('created_at', { ascending: false })
        .limit(100);

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as any);
      }

      const { data } = await query;
      setBookings((data as BookingWithDetails[]) || []);
      setLoading(false);
    };
    load();
  }, [statusFilter]);

  const statuses = ['all', 'posted', 'applied', 'accepted', 'in_progress', 'completed', 'cancelled'];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">{t('bookings')}</h1>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statuses.map(s => (
              <SelectItem key={s} value={s}>{s === 'all' ? 'All' : t(`status_${s}` as any)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {bookings.map(b => {
            const pkgName = b.packages ? (language === 'pt' ? b.packages.name_pt : b.packages.name_en) : '';
            return (
              <div key={b.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground truncate">{pkgName}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {b.addresses && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {b.addresses.city}</span>}
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {b.scheduled_date}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {b.scheduled_time}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <p className="font-bold text-foreground">€{Number(b.total_price).toFixed(2)}</p>
                  <Badge variant="secondary" className={statusColor[b.status] || 'bg-muted'}>
                    {t(`status_${b.status}` as any)}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminBookings;
