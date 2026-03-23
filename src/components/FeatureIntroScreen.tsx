import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface FeatureItem {
  icon: React.ElementType;
  textEn: string;
  textPt: string;
}

interface FeatureIntroScreenProps {
  /** Unique key used for localStorage caching, e.g. "job_market" */
  featureKey: string;
  /** Hero image — import and pass the asset */
  heroImage: string;
  heroAlt?: string;
  titleEn: string;
  titlePt: string;
  features: FeatureItem[];
  ctaEn: string;
  ctaPt: string;
  /** Optional back handler — shows a back arrow if provided */
  onBack?: () => void;
  children: React.ReactNode;
}

const STORAGE_PREFIX = 'clinlix_intro_';

const FeatureIntroScreen = ({
  featureKey,
  heroImage,
  heroAlt = '',
  titleEn,
  titlePt,
  features,
  ctaEn,
  ctaPt,
  onBack,
  children,
}: FeatureIntroScreenProps) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';

  const storageKey = `${STORAGE_PREFIX}${featureKey}_${user?.id ?? 'guest'}`;
  const [seen, setSeen] = useState(() => localStorage.getItem(storageKey) === '1');

  const handleStart = () => {
    localStorage.setItem(storageKey, '1');
    setSeen(true);
  };

  if (seen) return <>{children}</>;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-[100dvh] bg-background flex flex-col"
    >
      {/* Hero Image */}
      <div className="relative w-full aspect-[4/3] overflow-hidden">
        <img
          src={heroImage}
          alt={heroAlt}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        {onBack && (
          <button
            onClick={onBack}
            className="absolute top-4 left-4 h-10 w-10 rounded-full bg-background/90 backdrop-blur flex items-center justify-center shadow-sm active:scale-95 transition-transform"
          >
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 px-5 -mt-8 relative z-10">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="text-3xl font-extrabold text-foreground tracking-tight mb-6"
        >
          {pt ? titlePt : titleEn}
        </motion.h1>

        <div className="space-y-1">
          {features.map((feat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.08 }}
              className="flex items-start gap-3.5 py-3 border-b border-border/50 last:border-0"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <feat.icon className="h-[18px] w-[18px] text-primary" />
              </div>
              <p className="text-[15px] text-foreground leading-snug pt-1.5">
                {pt ? feat.textPt : feat.textEn}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="sticky bottom-0 px-5 pb-6 pt-4 bg-gradient-to-t from-background via-background to-transparent">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={handleStart}
            className="w-full h-14 rounded-2xl text-base font-bold gap-2"
          >
            {pt ? ctaPt : ctaEn}
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default FeatureIntroScreen;
