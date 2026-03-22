import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useProviderRating } from '@/hooks/use-provider-rating';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ProviderProfileCardProps {
  providerId: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  rating?: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
  className?: string;
  showBadge?: boolean;
}

const ProviderProfileCard = ({
  providerId,
  firstName,
  lastName,
  avatarUrl,
  rating: ratingProp,
  reviewCount: reviewCountProp,
  size = 'sm',
  className,
  showBadge = true,
}: ProviderProfileCardProps) => {
  const navigate = useNavigate();
  const { language } = useLanguage();

  // Only fetch if not provided via props
  const shouldFetch = ratingProp === undefined;
  const fetched = useProviderRating(shouldFetch ? providerId : undefined);
  const avgRating = ratingProp ?? fetched.avgRating;
  const reviewCount = reviewCountProp ?? fetched.reviewCount;

  const isNew = reviewCount === 0;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <button
        type="button"
        onClick={() => navigate(`/provider-profile/${providerId}`)}
        className="shrink-0 active:scale-95 transition-transform"
      >
        <UserAvatar
          firstName={firstName}
          lastName={lastName}
          avatarUrl={avatarUrl}
          size={size === 'md' ? 'md' : 'sm'}
        />
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn('font-bold text-foreground truncate', size === 'md' ? 'text-base' : 'text-sm')}>
          {firstName} {lastName}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5">
          {isNew ? (
            <span className="text-[11px] text-muted-foreground italic">
              {language === 'pt' ? 'Novo' : 'New'}
            </span>
          ) : (
            <>
              <StarRating rating={avgRating} size="sm" variant="provider" />
              <span className="text-[11px] font-medium text-muted-foreground">
                {avgRating} ({reviewCount})
              </span>
            </>
          )}
        </div>
        {showBadge && (
          <Badge variant="secondary" className="mt-1 text-[9px] uppercase tracking-wider px-2 py-0 h-4">
            {language === 'pt' ? 'Prestador' : 'Provider'}
          </Badge>
        )}
      </div>
    </div>
  );
};

export default ProviderProfileCard;
