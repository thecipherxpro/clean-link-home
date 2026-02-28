import UserAvatar from '@/components/UserAvatar';
import { useLanguage } from '@/i18n/LanguageContext';
import { Lock, Phone, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UserProfileCardProps {
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  isRevealed: boolean;
  className?: string;
}

const UserProfileCard = ({
  firstName,
  lastName,
  avatarUrl,
  phone,
  email,
  isRevealed,
  className,
}: UserProfileCardProps) => {
  const { language } = useLanguage();

  return (
    <div className={cn('flex items-center gap-4 rounded-2xl border border-border bg-card p-4', className)}>
      <UserAvatar firstName={firstName} lastName={lastName} avatarUrl={avatarUrl} size="lg" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-base font-semibold text-foreground truncate">
          {firstName} {lastName}
        </p>

        {/* Phone */}
        <div className="flex items-center gap-2 text-sm">
          <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          {isRevealed && phone ? (
            <span className="text-foreground">{phone}</span>
          ) : (
            <span className="flex items-center gap-1.5 text-muted-foreground/60">
              <span className="tracking-widest">••• ••• ••••</span>
              <Lock className="h-3 w-3" />
            </span>
          )}
        </div>

        {/* Email */}
        <div className="flex items-center gap-2 text-sm">
          <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          {isRevealed && email ? (
            <span className="text-foreground truncate">{email}</span>
          ) : (
            <span className="flex items-center gap-1.5 text-muted-foreground/60">
              <span className="tracking-widest">••••@••••.com</span>
              <Lock className="h-3 w-3" />
            </span>
          )}
        </div>

        {!isRevealed && (
          <p className="text-[10px] text-muted-foreground/50 mt-1">
            {language === 'pt' ? 'Disponível após aceitação' : 'Available after acceptance'}
          </p>
        )}
      </div>
    </div>
  );
};

export default UserProfileCard;
