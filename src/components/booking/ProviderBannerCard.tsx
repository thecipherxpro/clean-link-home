import { useNavigate } from 'react-router-dom';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import { useLanguage } from '@/i18n/LanguageContext';
import { MessageCircle, Phone, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProviderBannerCardProps {
  providerId: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  rating: number;
  reviewCount: number;
  phone?: string | null;
  onChat?: () => void;
  onCall?: () => void;
  className?: string;
}

const ProviderBannerCard = ({
  providerId, firstName, lastName, avatarUrl,
  rating, reviewCount, phone, onChat, onCall, className,
}: ProviderBannerCardProps) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const pt = language === 'pt';

  return (
    <div className={cn('rounded-2xl border-[1.5px] border-[hsl(var(--purple-icon)/0.25)] bg-card overflow-hidden', className)}>
      <div className="flex items-center gap-3.5 p-4">
        {/* Avatar with role badge overlay */}
        <button
          onClick={() => navigate(`/profile/${providerId}`)}
          className="relative shrink-0 active:scale-95 transition-transform"
        >
          <UserAvatar
            firstName={firstName}
            lastName={lastName}
            avatarUrl={avatarUrl}
            size="lg"
            className="h-14 w-14 text-lg ring-2 ring-[hsl(var(--purple-icon)/0.2)]"
          />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[hsl(var(--purple-icon))] px-2 py-[1px] text-[8px] font-black uppercase tracking-wider text-white shadow-sm">
            {pt ? 'Prestador' : 'Provider'}
          </span>
        </button>

        {/* Name + Rating */}
        <div className="flex-1 min-w-0">
          <button
            onClick={() => navigate(`/profile/${providerId}`)}
            className="block text-left"
          >
            <p className="text-[17px] font-black tracking-[-0.03em] text-foreground truncate leading-tight">
              {firstName} {lastName}
            </p>
          </button>
          <div className="flex items-center gap-2 mt-1">
            {reviewCount > 0 ? (
              <>
                <StarRating rating={rating} size="sm" variant="provider" />
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {rating.toFixed(1)} ({reviewCount})
                </span>
              </>
            ) : (
              <span className="text-[11px] font-semibold text-muted-foreground/70">
                {pt ? 'Novo prestador' : 'New provider'}
              </span>
            )}
          </div>
        </div>

        <ChevronRight
          className="h-5 w-5 text-muted-foreground/30 shrink-0"
          onClick={() => navigate(`/profile/${providerId}`)}
        />
      </div>

      {/* Action buttons row */}
      {(onChat || onCall || phone) && (
        <div className="flex border-t border-[hsl(var(--purple-icon)/0.12)]">
          {(onChat) && (
            <button
              onClick={onChat}
              className="flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold text-[hsl(var(--purple-icon))] transition-colors active:bg-[hsl(var(--purple-icon)/0.05)]"
            >
              <MessageCircle className="h-4 w-4" />
              {pt ? 'Mensagem' : 'Message'}
            </button>
          )}
          {(onCall || phone) && (
            <>
              {onChat && <div className="w-px bg-[hsl(var(--purple-icon)/0.12)]" />}
              <button
                onClick={onCall || (() => phone && window.open(`tel:${phone}`))}
                className="flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold text-[hsl(var(--purple-icon))] transition-colors active:bg-[hsl(var(--purple-icon)/0.05)]"
              >
                <Phone className="h-4 w-4" />
                {pt ? 'Ligar' : 'Call'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ProviderBannerCard;
