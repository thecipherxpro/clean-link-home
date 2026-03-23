import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import PortalHeader from '@/components/PortalHeader';
import {
  useNotifications,
  useMarkAsRead,
  useMarkAllRead,
  useDeleteNotification,
  Notification,
} from '@/hooks/use-notifications';
import { Bell, Trash2, CheckCheck, Package, MessageSquare, Star, CreditCard, Clock, Info } from 'lucide-react';
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { cn } from '@/lib/utils';
import { useState, useRef } from 'react';

const typeIcons: Record<string, typeof Bell> = {
  booking: Package,
  message: MessageSquare,
  review: Star,
  payment: CreditCard,
  extra_time: Clock,
  welcome: Bell,
  general: Info,
};

function groupByDate(notifications: Notification[], t: (k: any) => string) {
  const groups: { label: string; items: Notification[] }[] = [];
  const today: Notification[] = [];
  const yesterday: Notification[] = [];
  const earlier: Notification[] = [];

  for (const n of notifications) {
    const d = new Date(n.created_at);
    if (isToday(d)) today.push(n);
    else if (isYesterday(d)) yesterday.push(n);
    else earlier.push(n);
  }

  if (today.length) groups.push({ label: t('today'), items: today });
  if (yesterday.length) groups.push({ label: t('yesterday'), items: yesterday });
  if (earlier.length) groups.push({ label: t('earlier'), items: earlier });

  return groups;
}

const NotificationsPage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { data: notifications = [], isLoading } = useNotifications(user?.id);
  const markRead = useMarkAsRead();
  const markAllRead = useMarkAllRead();
  const deleteNotif = useDeleteNotification();

  const groups = groupByDate(notifications, t);
  const hasUnread = notifications.some((n) => !n.read);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <PortalHeader title={t('notifications')} showBack />

      {/* Mark all read */}
      {hasUnread && (
        <div className="flex justify-end px-5 pt-2">
          <button
            onClick={() => user && markAllRead.mutate(user.id)}
            className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary active:scale-95 transition-transform"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {t('mark_all_read')}
          </button>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 px-5 pt-3 pb-24">
        {isLoading ? (
          <div className="space-y-3 pt-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted/50" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-24 gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted/50">
              <Bell className="h-9 w-9 text-muted-foreground/50" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">{t('no_notifications')}</p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70 px-1">
                {group.label}
              </p>
              <div className="space-y-2">
                {group.items.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onRead={() => !n.read && markRead.mutate(n.id)}
                    onDelete={() => deleteNotif.mutate(n.id)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* Single notification item with swipe-to-delete */
const NotificationItem = ({
  notification: n,
  onRead,
  onDelete,
}: {
  notification: Notification;
  onRead: () => void;
  onDelete: () => void;
}) => {
  const Icon = typeIcons[n.type] || typeIcons.general;
  const [offsetX, setOffsetX] = useState(0);
  const startX = useRef(0);
  const swiping = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    swiping.current = true;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swiping.current) return;
    const diff = e.touches[0].clientX - startX.current;
    if (diff < 0) setOffsetX(Math.max(diff, -100));
  };
  const handleTouchEnd = () => {
    swiping.current = false;
    if (offsetX < -60) {
      onDelete();
    }
    setOffsetX(0);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Delete background */}
      <div className="absolute inset-0 flex items-center justify-end rounded-2xl bg-muted-foreground/20 px-5">
        <Trash2 className="h-5 w-5 text-muted-foreground" />
      </div>

      {/* Card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={onRead}
        style={{ transform: `translateX(${offsetX}px)`, transition: swiping.current ? 'none' : 'transform 0.3s ease' }}
        className={cn(
          'relative flex gap-3 rounded-2xl border p-3.5 transition-colors cursor-pointer',
          n.read
            ? 'border-border/40 bg-card'
            : 'border-blue-200/60 bg-blue-50/50 dark:border-blue-900/30 dark:bg-blue-950/20'
        )}
      >
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            n.read ? 'bg-muted/60 text-muted-foreground' : 'bg-blue-100/70 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={cn('text-sm leading-tight', n.read ? 'font-medium text-foreground' : 'font-semibold text-foreground')}>
              {n.title}
            </p>
            {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{n.body}</p>
          <p className="mt-1 text-[11px] text-muted-foreground/60">
            {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
