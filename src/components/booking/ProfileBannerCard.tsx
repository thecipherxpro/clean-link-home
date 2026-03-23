import { useNavigate } from 'react-router-dom';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import { useLanguage } from '@/i18n/LanguageContext';
import { ChevronRight, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProfileBannerCardProps {
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  rating: number;
  reviewCount: number;
  /** Label for stats — e.g. "jobs", "bookings" */
  statsLabel?: string;
  onChat?: () => void;
  className?: string;
}

const ProfileBannerCard = ({
  userId,
  firstName,
  lastName,
  avatarUrl,
  rating,
  reviewCount,
  statsLabel,
  onChat,
  className,
}: ProfileBannerCardProps) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const pt = language === 'pt';

  const defaultLabel = pt ? 'trabalhos' : 'bookings';
  const label = statsLabel || defaultLabel;

  return (
    <div className={cn('rounded-2xl border bg-card overflow-hidden', className)}>
      {/* Main row */}
      <div className="flex items-center gap-3.5 p-4">
        <button
          onClick={() => navigate(`/profile/${userId}`)}
          className="shrink-0 active:scale-95 transition-transform"
        >
          <UserAvatar
            firstName={firstName}
            lastName={lastName}
            avatarUrl={avatarUrl}
            size="lg"
            className="h-12 w-12 text-base bg-foreground text-background"
          />
        </button>

        <div className="flex-1 min-w-0">
          <button
            onClick={() => navigate(`/profile/${userId}`)}
            className="block text-left"
          >
            <p className="text-[15px] font-bold tracking-tight text-foreground truncate leading-tight">
              {firstName} {lastName}
            </p>
          </button>
          <div className="flex items-center gap-2 mt-1">
            <StarRating rating={rating} size="sm" variant="customer" />
            <span className="text-[11px] font-semibold text-muted-foreground">
              {rating.toFixed(1)} avg · {reviewCount} {label}
            </span>
          </div>
        </div>

        <ChevronRight
          className="h-5 w-5 text-muted-foreground/30 shrink-0 cursor-pointer"
          onClick={() => navigate(`/profile/${userId}`)}
        />
      </div>

      {/* Optional chat button */}
      {onChat && (
        <div className="border-t">
          <button
            onClick={onChat}
            className="w-full flex items-center justify-center gap-2 py-3 text-xs font-bold text-muted-foreground transition-colors active:bg-accent"
          >
            <Search className="h-4 w-4" />
            {pt ? `Conversar com ${firstName}` : `Chat with ${firstName}`}
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileBannerCard;
