import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BarChart3 } from 'lucide-react';

const COLORS = ['hsl(213, 94%, 48%)', 'hsl(152, 69%, 40%)', 'hsl(38, 92%, 50%)', 'hsl(280, 60%, 50%)', 'hsl(0, 84%, 60%)'];

const AdminAnalytics = () => {
  const { t } = useLanguage();
  const [statusData, setStatusData] = useState<{ name: string; value: number }[]>([]);
  const [revenueData, setRevenueData] = useState<{ date: string; revenue: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: bookings } = await supabase.from('bookings').select('status, total_price, scheduled_date');

      if (bookings) {
        // Status distribution
        const statusCounts: Record<string, number> = {};
        bookings.forEach(b => {
          statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
        });
        setStatusData(Object.entries(statusCounts).map(([name, value]) => ({ name, value })));

        // Revenue by date (last 30 days)
        const revByDate: Record<string, number> = {};
        bookings.forEach(b => {
          if (b.scheduled_date) {
            revByDate[b.scheduled_date] = (revByDate[b.scheduled_date] || 0) + Number(b.total_price);
          }
        });
        const sorted = Object.entries(revByDate)
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-30)
          .map(([date, revenue]) => ({ date, revenue }));
        setRevenueData(sorted);
      }

      setLoading(false);
    };
    load();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">{t('analytics')}</h1>

      {loading ? (
        <div className="space-y-6">
          <div className="h-64 rounded-2xl bg-muted animate-pulse" />
          <div className="h-64 rounded-2xl bg-muted animate-pulse" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Revenue Chart */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="text-lg font-semibold text-foreground mb-4">Revenue by Date</h3>
            {revenueData.length === 0 ? (
              <div className="h-48 flex items-center justify-center">
                <p className="text-sm text-muted-foreground">No data yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="hsl(213, 94%, 48%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Status Distribution */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="text-lg font-semibold text-foreground mb-4">Booking Status Distribution</h3>
            {statusData.length === 0 ? (
              <div className="h-48 flex items-center justify-center">
                <p className="text-sm text-muted-foreground">No data yet</p>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="50%" height={200}>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                      {statusData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1">
                  {statusData.map((s, i) => (
                    <div key={s.name} className="flex items-center gap-2 text-sm">
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-muted-foreground capitalize">{s.name}</span>
                      <span className="font-medium text-foreground">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAnalytics;
