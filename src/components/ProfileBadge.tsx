import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProfileBadgeProps {
  icon: LucideIcon;
  label: string;
  colorClass?: string;
  className?: string;
}

const ProfileBadge = ({ icon: Icon, label, colorClass, className }: ProfileBadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
      colorClass || 'bg-muted text-muted-foreground border-border',
      className
    )}
  >
    <Icon className="h-3 w-3 shrink-0" />
    {label}
  </span>
);

export default ProfileBadge;
