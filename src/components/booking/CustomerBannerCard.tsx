import { useNavigate } from 'react-router-dom';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import { useLanguage } from '@/i18n/LanguageContext';
import { MessageCircle, Phone, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCustomerRating } from '@/hooks/use-customer-rating';

interface CustomerBannerCardProps {
  customerId: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  phone?: string | null;
  onChat?: () => void;
  onCall?: () => void;
  className?: string;
}

const CustomerBannerCard = ({
  customerId, firstName, lastName, avatarUrl,
  phone, onChat, onCall, className,
}: CustomerBannerCardProps) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const pt = language === 'pt';
  const { data: ratingData } = useCustomerRating(customerId);
  const rating = ratingData?.avg_rating || 0;
  const reviewCount = ratingData?.review_count || 0;

  return (
    <div className={cn('rounded-2xl border-[1.5px] border-emerald-500/25 bg-card overflow-hidden', className)}>
      <div className="flex items-center gap-3.5 p-4">
        <button
          onClick={() => navigate(`/profile/${customerId}`)}
          className="relative shrink-0 active:scale-95 transition-transform"
        >
          <UserAvatar
            firstName={firstName}
            lastName={lastName}
            avatarUrl={avatarUrl}
            size="lg"
            className="h-14 w-14 text-lg ring-2 ring-emerald-500/20"
          />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-emerald-500 px-2 py-[1px] text-[8px] font-black uppercase tracking-wider text-white shadow-sm">
            {pt ? 'Cliente' : 'Customer'}
          </span>
        </button>

        <div className="flex-1 min-w-0">
          <button onClick={() => navigate(`/profile/${customerId}`)} className="block text-left">
            <p className="text-[17px] font-black tracking-[-0.03em] text-foreground truncate leading-tight">
              {firstName} {lastName}
            </p>
          </button>
          <div className="flex items-center gap-2 mt-1">
            {reviewCount > 0 ? (
              <>
                <StarRating rating={rating} size="sm" variant="customer" />
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {rating.toFixed(1)} ({reviewCount})
                </span>
              </>
            ) : (
              <span className="text-[11px] font-semibold text-muted-foreground/70">
                {pt ? 'Novo cliente' : 'New customer'}
              </span>
            )}
          </div>
        </div>

        <ChevronRight
          className="h-5 w-5 text-muted-foreground/30 shrink-0 cursor-pointer"
          onClick={() => navigate(`/profile/${customerId}`)}
        />
      </div>

      {(onChat || onCall || phone) && (
        <div className="flex border-t border-emerald-500/12">
          {onChat && (
            <button
              onClick={onChat}
              className="flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 transition-colors active:bg-emerald-500/5"
            >
              <MessageCircle className="h-4 w-4" />
              {pt ? 'Mensagem' : 'Message'}
            </button>
          )}
          {(onCall || phone) && (
            <>
              {onChat && <div className="w-px bg-emerald-500/12" />}
              <button
                onClick={onCall || (() => phone && window.open(`tel:${phone}`))}
                className="flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 transition-colors active:bg-emerald-500/5"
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

export default CustomerBannerCard;
