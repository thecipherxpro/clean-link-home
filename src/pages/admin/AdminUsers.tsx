import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, Users as UsersIcon } from 'lucide-react';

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

const roleColor: Record<string, string> = {
  admin: 'bg-destructive/10 text-destructive',
  customer: 'bg-primary/10 text-primary',
  provider: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

const AdminUsers = () => {
  const { t } = useLanguage();
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data: profiles } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      const { data: roles } = await supabase.from('user_roles').select('*');

      const roleMap: Record<string, string[]> = {};
      (roles || []).forEach(r => {
        if (!roleMap[r.user_id]) roleMap[r.user_id] = [];
        roleMap[r.user_id].push(r.role);
      });

      const merged: UserWithRole[] = (profiles || []).map(p => ({
        ...p,
        roles: roleMap[p.user_id] || [],
      }));

      setUsers(merged);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    return !q || `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) || u.roles.some(r => r.includes(q));
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">{t('users')}</h1>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={t('search') + '...'}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10 rounded-xl"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <UsersIcon className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No users found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(u => {
            const initials = `${(u.first_name[0] || '').toUpperCase()}${(u.last_name[0] || '').toUpperCase()}`;
            return (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{u.first_name} {u.last_name}</p>
                  <p className="text-xs text-muted-foreground">{u.country || '—'} · {u.phone || '—'}</p>
                </div>
                <div className="flex gap-1">
                  {u.roles.map(r => (
                    <Badge key={r} variant="secondary" className={roleColor[r] || 'bg-muted'}>{r}</Badge>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
