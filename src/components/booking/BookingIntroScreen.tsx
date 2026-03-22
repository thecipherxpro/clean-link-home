import { useLanguage } from '@/i18n/LanguageContext';
import { motion } from 'framer-motion';
import { MapPin, CalendarDays, Sparkles, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import bookingIntroImg from '@/assets/booking-intro.jpg';

interface Props {
  onStart: () => void;
}

const FEATURES = [
  { icon: MapPin, keyEn: 'Select your address and we match the perfect package', keyPt: 'Selecione seu endereço e combinamos o pacote perfeito' },
  { icon: CalendarDays, keyEn: 'Choose your date, time & frequency', keyPt: 'Escolha data, hora e frequência' },
  { icon: Sparkles, keyEn: 'Add extras like oven, fridge or laundry', keyPt: 'Adicione extras como forno, frigorífico ou roupa' },
  { icon: Shield, keyEn: 'Verified cleaners with reviews & ratings', keyPt: 'Profissionais verificados com avaliações' },
] as const;

const BookingIntroScreen = ({ onStart }: Props) => {
  const { t, language } = useLanguage();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-background flex flex-col"
    >
      {/* Hero Image */}
      <div className="relative w-full aspect-[4/3] overflow-hidden">
        <img
          src={bookingIntroImg}
          alt="Cleaning service"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
      </div>

      {/* Content */}
      <div className="flex-1 px-5 -mt-8 relative z-10">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="text-3xl font-extrabold text-foreground tracking-tight mb-6"
        >
          {language === 'pt' ? 'Agende sua Limpeza' : 'Book a Cleaning'}
        </motion.h1>

        <div className="space-y-1">
          {FEATURES.map((feat, i) => (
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
                {language === 'pt' ? feat.keyPt : feat.keyEn}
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
          transition={{ delay: 0.6 }}
        >
          <Button
            onClick={onStart}
            className="w-full h-14 rounded-2xl text-base font-bold gap-2"
          >
            <Sparkles className="h-4.5 w-4.5" />
            {language === 'pt' ? 'Começar a Agendar' : 'Start Booking'}
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default BookingIntroScreen;
