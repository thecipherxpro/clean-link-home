import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAdminUsers } from '@/hooks/use-queries';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import UserAvatar from '@/components/UserAvatar';
import { Search, Users as UsersIcon } from 'lucide-react';

const roleColor: Record<string, string> = {
  admin: 'bg-destructive/10 text-destructive',
  customer: 'bg-primary/10 text-primary',
  provider: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

const AdminUsers = () => {
  const { t } = useLanguage();
  const { data: users = [], isLoading: loading } = useAdminUsers();
  const [search, setSearch] = useState('');

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    return !q || `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) || u.roles.some(r => r.includes(q));
  });

  return (
    <div>
      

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
            return (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                <UserAvatar firstName={u.first_name} lastName={u.last_name} size="md" />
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
