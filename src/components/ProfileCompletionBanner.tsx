import { useLanguage } from '@/i18n/LanguageContext';

interface ProfileCompletionBannerProps {
  percent: number;
  onEditNow: () => void;
  role?: 'customer' | 'provider';
}

const ProfileCompletionBanner = ({ percent, onEditNow, role = 'provider' }: ProfileCompletionBannerProps) => {
  const { language } = useLanguage();
  const pt = language === 'pt';

  if (percent >= 100) return null;

  const isCustomer = role === 'customer';
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  const strokeColor = isCustomer ? '#ef4444' : '#f59e0b';
  const bgClass = isCustomer ? 'bg-red-50 dark:bg-red-950/20' : 'bg-amber-50 dark:bg-amber-950/30';
  const percentColor = isCustomer ? 'text-red-500' : 'text-amber-600';

  const subtitle = isCustomer
    ? (pt ? 'Perfis completos recebem melhores combinações com prestadores' : 'Complete profiles get better matches with cleaners')
    : (pt ? 'Um perfil completo recebe 3× mais ofertas' : 'A complete profile gets 3× more shift offers');

  return (
    <div className={`flex items-center gap-4 rounded-2xl ${bgClass} p-4`}>
      {/* Progress ring */}
      <div className="relative shrink-0 h-14 w-14">
        <svg viewBox="0 0 48 48" className="h-14 w-14 -rotate-90">
          <circle cx="24" cy="24" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="3.5" />
          <circle
            cx="24" cy="24" r={radius} fill="none"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${percentColor}`}>
          {percent}%
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-foreground">
          {pt ? 'Complete o seu perfil' : 'Complete your profile'}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {subtitle}
        </p>
        <button
          onClick={onEditNow}
          className="text-xs font-semibold text-primary mt-1 inline-flex items-center gap-0.5"
        >
          {pt ? 'Editar agora →' : 'Edit now →'}
        </button>
      </div>
    </div>
  );
};

export default ProfileCompletionBanner;
