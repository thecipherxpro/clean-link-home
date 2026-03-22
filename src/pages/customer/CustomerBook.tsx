import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useSwipeNavigation } from '@/hooks/use-swipe-navigation';
import { cn, formatTime12h } from '@/lib/utils';
import { format } from 'date-fns';
import { ChevronRight, Sparkles, MapPin, Package, Star, CalendarDays, ClipboardCheck } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import type { Tables } from '@/integrations/supabase/types';

import BookingStepAddress from '@/components/booking/BookingStepAddress';
import BookingStepPackage from '@/components/booking/BookingStepPackage';
import BookingStepExtras from '@/components/booking/BookingStepExtras';
import BookingStepSchedule, { DISCOUNT_MAP, generateCleaningDates, type Frequency } from '@/components/booking/BookingStepSchedule';
import BookingStepReview from '@/components/booking/BookingStepReview';
import BookingPriceBar from '@/components/booking/BookingPriceBar';
import BookingIntroScreen from '@/components/booking/BookingIntroScreen';

import { useAddresses } from '@/hooks/use-addresses';
import { useActivePackagesAndExtras } from '@/hooks/use-packages';

type Address = Tables<'addresses'>;
type PackageRow = Tables<'packages'>;
type ExtraRow = Tables<'extras'>;

const STEPS = ['address', 'package', 'extras', 'schedule', 'review'] as const;

const STEP_ICONS = [MapPin, Package, Star, CalendarDays, ClipboardCheck];

const bedroomToPackageType = (beds: number): string => {
  if (beds === 0) return 'bachelor';
  if (beds === 1) return '1bed';
  if (beds === 2) return '2bed';
  if (beds === 3) return '3bed';
  return '4bed';
};

const FREQ_TO_SCHEDULE: Record<string, string> = {
  weekly: 'weekly',
  biweekly: 'biweekly',
  monthly: 'monthly',
};

const DAY_MAP: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };

const CustomerBook = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { data: addresses = [], isLoading: addressesLoading } = useAddresses(user?.id);
  const { data: pkgData, isLoading: pkgLoading } = useActivePackagesAndExtras();
  const packages = pkgData?.packages || [];
  const extras = pkgData?.extras || [];
  const loading = addressesLoading || pkgLoading;

  const [showIntro, setShowIntro] = useState(false);
  const [introChecked, setIntroChecked] = useState(false);
  const [step, setStep] = useState(0);

  // Show intro screen on first booking
  useEffect(() => {
    if (!user) return;
    const key = `clinlix_booking_intro_${user.id}`;
    if (!localStorage.getItem(key)) {
      setShowIntro(true);
    }
    setIntroChecked(true);
  }, [user]);

  const dismissIntro = useCallback(() => {
    if (user) localStorage.setItem(`clinlix_booking_intro_${user.id}`, '1');
    setShowIntro(false);
  }, [user]);

  // Selections
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [selectedPackage, setSelectedPackage] = useState<PackageRow | null>(null);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('once');
  const [endDate, setEndDate] = useState<Date>();
  const [posting, setPosting] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  // Book Again pre-fill from query params
  useEffect(() => {
    if (prefilled || loading || !addresses.length) return;
    const paramAddressId = searchParams.get('addressId');
    const paramExtras = searchParams.get('extras');

    if (paramAddressId) {
      const addr = addresses.find(a => a.id === paramAddressId);
      if (addr) {
        setSelectedAddressId(paramAddressId);
        // Skip intro if pre-filling
        if (showIntro && user) {
          localStorage.setItem(`clinlix_booking_intro_${user.id}`, '1');
          setShowIntro(false);
        }
      }
    }
    if (paramExtras) {
      setSelectedExtras(paramExtras.split(','));
    }
    setPrefilled(true);
  }, [loading, addresses, searchParams, prefilled]);

  // Auto-advance to schedule step when pre-filling
  useEffect(() => {
    if (!prefilled || !selectedAddressId || !selectedPackage) return;
    const paramAddressId = searchParams.get('addressId');
    if (paramAddressId && step === 0) {
      setStep(3); // Jump to schedule step
    }
  }, [prefilled, selectedAddressId, selectedPackage]);

  const swipeHandlers = useSwipeNavigation({
    onSwipeLeft: () => { if (step < STEPS.length - 1 && canNext()) setStep(s => s + 1); },
    onSwipeRight: () => { if (step > 0) setStep(s => s - 1); },
  });

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  useEffect(() => {
    if (!selectedAddress) return;
    const pkgType = bedroomToPackageType(selectedAddress.num_bedrooms);
    const country = selectedAddress.country;
    const pkg = packages.find(p => p.package_type === pkgType && p.country === country);
    setSelectedPackage(pkg || null);
  }, [selectedAddressId, packages]);

  const filteredExtras = extras.filter(e => selectedAddress && e.country === selectedAddress.country);

  const totalTime = () => {
    let t = selectedPackage?.base_time_minutes || 0;
    filteredExtras.filter(e => selectedExtras.includes(e.id)).forEach(e => { t += e.time_minutes; });
    return t;
  };

  const totalPrice = () => {
    let p = Number(selectedPackage?.base_price || 0);
    filteredExtras.filter(e => selectedExtras.includes(e.id)).forEach(e => { p += Number(e.price); });
    return p;
  };

  const discount = DISCOUNT_MAP[frequency];

  const canNext = () => {
    if (step === 0) return !!selectedAddressId;
    if (step === 1) return !!selectedPackage;
    if (step === 2) return true;
    if (step === 3) return !!selectedDate && !!selectedTime && (frequency === 'once' || !!endDate);
    return true;
  };

  const toggleExtra = (id: string) => {
    setSelectedExtras(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Generate all cleaning dates for recurring bookings
  const cleaningDates = useMemo(() => {
    if (frequency === 'once' || !selectedDate || !endDate) return [];
    return generateCleaningDates(selectedDate, endDate, frequency);
  }, [selectedDate, endDate, frequency]);

  const numCleanings = frequency === 'once' ? 1 : cleaningDates.length;

  const handlePost = async () => {
    if (!user || !selectedPackage || !selectedDate || !selectedAddress) return;
    setPosting(true);

    const extrasPayload = filteredExtras
      .filter(e => selectedExtras.includes(e.id))
      .map(e => ({ id: e.id, name: language === 'pt' ? e.name_pt : e.name_en, price: e.price, time_minutes: e.time_minutes }));

    const finalPrice = discount > 0 ? totalPrice() * (1 - discount / 100) : totalPrice();

    let error: any = null;

    if (frequency === 'once') {
      // Single booking — simple insert
      const res = await supabase.from('bookings').insert({
        customer_id: user.id,
        address_id: selectedAddress.id,
        package_id: selectedPackage.id,
        scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
        scheduled_time: selectedTime,
        extras: extrasPayload,
        total_price: finalPrice,
        total_time_minutes: totalTime(),
        notes: notes.trim() || null,
        status: 'posted',
      });
      error = res.error;
    } else {
      // Recurring — create schedule first, then batch insert all dates as bookings
      const scheduleFreq = FREQ_TO_SCHEDULE[frequency] as 'weekly' | 'biweekly' | 'monthly';
      const { data: scheduleData, error: scheduleError } = await supabase.from('recurring_schedules').insert({
        customer_id: user.id,
        address_id: selectedAddress.id,
        package_id: selectedPackage.id,
        frequency: scheduleFreq,
        preferred_day: selectedDate.getDay(),
        preferred_time: selectedTime,
        start_date: format(selectedDate, 'yyyy-MM-dd'),
        end_date: endDate ? format(endDate, 'yyyy-MM-dd') : null,
        total_price_per_visit: finalPrice,
        discount_percent: discount,
        extras: extrasPayload,
        notes: notes.trim() || null,
      }).select('id').single();

      if (scheduleError) {
        error = scheduleError;
      } else if (scheduleData) {
        // Batch insert all cleaning dates as individual bookings
        const datesToInsert = cleaningDates.length > 0 ? cleaningDates : [selectedDate];
        const bookingsArray = datesToInsert.map(d => ({
          customer_id: user.id,
          address_id: selectedAddress.id,
          package_id: selectedPackage.id,
          scheduled_date: format(d, 'yyyy-MM-dd'),
          scheduled_time: selectedTime,
          extras: extrasPayload,
          total_price: finalPrice,
          total_time_minutes: totalTime(),
          notes: notes.trim() || null,
          status: 'posted' as const,
          schedule_id: scheduleData.id,
        }));

        const res = await supabase.from('bookings').insert(bookingsArray);
        error = res.error;
      }
    }

    setPosting(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('booking_posted') });
      navigate('/customer/bookings');
    }
  };

  if (showIntro && introChecked) {
    return <BookingIntroScreen onStart={dismissIntro} />;
  }

  return (
    <div className="min-h-screen bg-background pb-52">
      <PortalHeader
        title={t('cleaning_package')}
        showBack
        onBack={step > 0 ? () => setStep(s => s - 1) : undefined}
      />

      <div className="px-5 pt-3" {...swipeHandlers}>
        {/* Step Progress Dots */}
        <div className="mb-5 flex items-center justify-center gap-2">
          {STEPS.map((_, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <button
                key={i}
                onClick={() => i < step && setStep(i)}
                className={cn(
                  'flex items-center justify-center rounded-full transition-all',
                  i === step
                    ? 'h-9 w-9 bg-primary text-primary-foreground shadow-md'
                    : i < step
                      ? 'h-7 w-7 bg-primary/20 text-primary cursor-pointer'
                      : 'h-7 w-7 bg-muted text-muted-foreground'
                )}
              >
                <Icon className={cn(i === step ? 'h-4.5 w-4.5' : 'h-3.5 w-3.5')} />
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {step === 0 && (
              <BookingStepAddress
                key="address"
                addresses={addresses}
                selectedAddressId={selectedAddressId}
                onSelect={setSelectedAddressId}
              />
            )}
            {step === 1 && (
              <BookingStepPackage
                key="package"
                selectedPackage={selectedPackage}
              />
            )}
            {step === 2 && (
              <BookingStepExtras
                key="extras"
                extras={filteredExtras}
                selectedExtras={selectedExtras}
                onToggle={toggleExtra}
              />
            )}
            {step === 3 && (
              <BookingStepSchedule
                key="schedule"
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                selectedTime={selectedTime}
                onSelectTime={setSelectedTime}
                notes={notes}
                onChangeNotes={setNotes}
                frequency={frequency}
                onChangeFrequency={setFrequency}
                basePrice={totalPrice()}
                endDate={endDate}
                onSelectEndDate={setEndDate}
              />
            )}
            {step === 4 && selectedPackage && selectedAddress && selectedDate && (
              <BookingStepReview
                key="review"
                address={selectedAddress}
                pkg={selectedPackage}
                extras={filteredExtras}
                selectedExtras={selectedExtras}
                date={selectedDate}
                time={selectedTime}
                notes={notes}
                frequency={frequency}
                totalPrice={totalPrice()}
                totalTime={totalTime()}
                numCleanings={numCleanings}
                endDate={endDate}
              />
            )}
          </AnimatePresence>
        )}

      </div>

      {/* Sticky Bottom: Price Bar + Navigation */}
      <div className="fixed bottom-[72px] left-0 right-0 z-30 px-4 pb-2 space-y-2">
        <BookingPriceBar
          totalPrice={totalPrice()}
          totalTime={totalTime()}
          discount={discount}
          visible={step >= 1 && step <= 3 && !!selectedPackage}
          numCleanings={numCleanings}
        />

        {!loading && (
          <div className="flex gap-3">
            {step > 0 && (
              <Button
                variant="outline"
                onClick={() => setStep(s => s - 1)}
                className="flex-1 rounded-xl h-12 border-2 font-bold"
              >
                {t('back')}
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button
                onClick={() => setStep(s => s + 1)}
                disabled={!canNext()}
                className="flex-1 gap-2 rounded-xl h-12 font-bold"
              >
                {t('next')} <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                onClick={handlePost}
                disabled={posting}
                className="flex-1 gap-2 rounded-xl h-12 font-bold"
              >
                <Sparkles className="h-4 w-4" />
                {posting ? t('posting') : t('post_to_market')}
              </Button>
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default CustomerBook;
