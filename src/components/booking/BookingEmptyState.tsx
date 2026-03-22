import { Skeleton } from '@/components/ui/skeleton';
import { Sparkles } from 'lucide-react';

export const LoadingSkeleton = () => (
  <div className="space-y-3">
    {[1, 2, 3].map(i => (
      <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    ))}
  </div>
);

export const EmptyState = ({
  icon, title, subtitle, actionLabel, onAction,
}: {
  icon: React.ReactNode; title: string; subtitle: string;
  actionLabel?: string; onAction?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">{icon}</div>
    <p className="text-lg font-black text-foreground mb-1 tracking-tight">{title}</p>
    <p className="text-sm text-muted-foreground mb-6 text-center max-w-[260px] leading-relaxed">{subtitle}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
      >
        <Sparkles className="h-4 w-4" />
        {actionLabel}
      </button>
    )}
  </div>
);
