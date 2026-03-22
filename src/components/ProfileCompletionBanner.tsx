import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { ChevronRight } from 'lucide-react';

interface ProfileCompletionBannerProps {
  percent: number;
}

const ProfileCompletionBanner = ({ percent }: ProfileCompletionBannerProps) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <button
      onClick={() => navigate(`/profile/${user?.id}`)}
      className="flex w-full items-center gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 active:scale-[0.98] transition-transform"
    >
      {/* Progress ring */}
      <div className="relative shrink-0 h-14 w-14">
        <svg viewBox="0 0 52 52" className="h-14 w-14 -rotate-90">
          <circle cx="26" cy="26" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
          <circle
            cx="26" cy="26" r={radius} fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-primary">
          {percent}%
        </span>
      </div>

      <div className="flex-1 text-left min-w-0">
        <p className="text-sm font-bold text-primary">
          {pt ? 'Ver Perfil Público' : 'View Public Profile'}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {pt
            ? 'Um perfil completo recebe 3x mais ofertas'
            : 'A complete profile gets 3x more offers'}
        </p>
      </div>

      <ChevronRight className="h-5 w-5 shrink-0 text-primary" />
    </button>
  );
};

export default ProfileCompletionBanner;
