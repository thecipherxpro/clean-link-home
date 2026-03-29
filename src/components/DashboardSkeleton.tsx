import { Skeleton } from '@/components/ui/skeleton';

/** Reusable skeleton for dashboard pages — stats row + menu items */
const DashboardSkeleton = () => (
  <div className="space-y-5 pt-2 px-5">
    {/* Stats skeleton */}
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-3 divide-x divide-border">
        {[1, 2, 3].map(i => (
          <div key={i} className="flex flex-col items-center gap-2 px-2">
            <Skeleton className="h-5 w-5 rounded-full" />
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
    </div>
    {/* CTA skeleton */}
    <Skeleton className="h-14 w-full rounded-2xl" />
    {/* Menu items skeleton */}
    <div className="space-y-1">
      {[1, 2, 3, 4].map(i => (
        <Skeleton key={i} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  </div>
);

export default DashboardSkeleton;
