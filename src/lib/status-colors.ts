/**
 * ─── SHARED STATUS COLOR UTILITY ───
 * Single source of truth for booking status colors.
 * Import from '@/lib/status-colors' — never re-declare locally.
 */

export const statusColor = (status: string): string => {
  switch (status) {
    case 'posted': return 'bg-muted text-muted-foreground';
    case 'applied': return 'bg-chart-4/15 text-chart-4';
    case 'accepted': return 'bg-chart-2/15 text-chart-2';
    case 'on_the_way':
    case 'arrived':
    case 'job_started':
    case 'in_progress': return 'bg-primary/15 text-primary';
    case 'completed': return 'bg-success/15 text-success';
    case 'cancelled': return 'bg-destructive/15 text-destructive';
    default: return 'bg-muted text-muted-foreground';
  }
};
