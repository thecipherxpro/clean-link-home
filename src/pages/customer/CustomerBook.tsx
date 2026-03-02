import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useSwipeNavigation } from '@/hooks/use-swipe-navigation';
import { cn, formatTime12h } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarIcon, MapPin, Package, Sparkles, Clock, Check, ChevronRight, ArrowLeft } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type Address = Tables<'addresses'>;
type PackageRow = Tables<'packages'>;
type ExtraRow = Tables<'extras'>;

const STEPS = ['select_address', 'select_package', 'select_extras', 'select_date_time', 'review_booking'] as const;

const timeSlots = Array.from({ length: 11 }, (_, i) => {
  const hour = 8 + i;
  return `${String(hour).padStart(2, '0')}:00`;
});

const bedroomToPackageType = (beds: number): string => {
  if (beds === 0) return 'bachelor';
  if (beds === 1) return '1bed';
  if (beds === 2) return '2bed';
  if (beds === 3) return '3bed';
  return '4bed';
};

const CustomerBook = () => {
  const { t, language } = useLanguage();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [extras, setExtras] = useState<ExtraRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Selections
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [selectedPackage, setSelectedPackage] = useState<PackageRow | null>(null);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [notes, setNotes] = useState('');

  const swipeHandlers = useSwipeNavigation({
    onSwipeLeft: () => {
      if (step < STEPS.length - 1 && canNext()) setStep(s => s + 1);
    },
    onSwipeRight: () => {
      if (step > 0) setStep(s => s - 1);
    },
  });
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const [addrRes, pkgRes, extRes] = await Promise.all([
        supabase.from('addresses').select('*').eq('user_id', user.id).order('created_at'),
        supabase.from('packages').select('*').eq('is_active', true),
        supabase.from('extras').select('*').eq('is_active', true),
      ]);
      setAddresses(addrRes.data || []);
      setPackages(pkgRes.data || []);
      setExtras(extRes.data || []);
      setLoading(false);
    };
    load();
  }, [user]);

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  // Auto-select package when address is selected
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

  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}${t('hours')}${m > 0 ? ` ${m}${t('minutes')}` : ''}` : `${m}${t('minutes')}`;
  };

  const canNext = () => {
    if (step === 0) return !!selectedAddressId;
    if (step === 1) return !!selectedPackage;
    if (step === 2) return true; // extras optional
    if (step === 3) return !!selectedDate && !!selectedTime;
    return true;
  };

  const handlePost = async () => {
    if (!user || !selectedPackage || !selectedDate || !selectedAddress) return;
    setPosting(true);

    const extrasPayload = filteredExtras
      .filter(e => selectedExtras.includes(e.id))
      .map(e => ({ id: e.id, name: language === 'pt' ? e.name_pt : e.name_en, price: e.price, time_minutes: e.time_minutes }));

    const { error } = await supabase.from('bookings').insert({
      customer_id: user.id,
      address_id: selectedAddress.id,
      package_id: selectedPackage.id,
      scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
      scheduled_time: selectedTime,
      extras: extrasPayload,
      total_price: totalPrice(),
      total_time_minutes: totalTime(),
      notes: notes.trim() || null,
      status: 'posted',
    });

    setPosting(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('booking_posted') });
      navigate('/customer/bookings');
    }
  };

  const pkgName = selectedPackage ? (language === 'pt' ? selectedPackage.name_pt : selectedPackage.name_en) : '';

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader
        title={t('cleaning_package')}
        showBack
        onBack={step > 0 ? () => setStep(s => s - 1) : undefined}
      />
      <div className="px-5 pt-2" {...swipeHandlers}>
        {/* Step indicator */}
        <p className="text-xs text-muted-foreground mb-2">{t('step')} {step + 1} {t('of')} {STEPS.length}</p>

        {/* Progress */}
        <div className="mb-6 flex gap-1.5">
          {STEPS.map((_, i) => (
            <div key={i} className={cn('h-1 flex-1 rounded-full transition-colors', i <= step ? 'bg-primary' : 'bg-muted')} />
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : (
          <>
            {/* Step 0: Select Address */}
            {step === 0 && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">{t('select_address')}</h2>
                {addresses.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-card p-6 text-center">
                    <MapPin className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground mb-3">{t('no_addresses')}</p>
                    <Button variant="outline" onClick={() => navigate('/customer/addresses')}>{t('add_address')}</Button>
                  </div>
                ) : (
                  addresses.map(addr => (
                    <button
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all',
                        selectedAddressId === addr.id
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border bg-card hover:bg-accent'
                      )}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">{addr.label}</p>
                        <p className="text-sm text-muted-foreground">{addr.street}, {addr.city}</p>
                      </div>
                      {selectedAddressId === addr.id && <Check className="h-5 w-5 text-primary" />}
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Step 1: Package (auto-selected) */}
            {step === 1 && selectedPackage && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">{t('select_package')}</h2>
                <p className="text-sm text-muted-foreground">{t('package_auto_selected')}</p>
                <div className="rounded-2xl border border-primary bg-primary/5 p-5 ring-1 ring-primary">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-lg">{pkgName}</p>
                      <p className="text-sm text-muted-foreground">€{Number(selectedPackage.base_price).toFixed(2)}</p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{t('package_includes')}</p>
                  <div className="mt-2 flex items-center gap-1.5 text-sm text-primary font-medium">
                    <Clock className="h-4 w-4" />
                    {t('base_time')}: {formatTime(selectedPackage.base_time_minutes)}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Extras */}
            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">{t('extras')}</h2>
                <p className="text-sm text-muted-foreground">{t('each_extra_time')}</p>
                {filteredExtras.map(extra => {
                  const name = language === 'pt' ? extra.name_pt : extra.name_en;
                  const checked = selectedExtras.includes(extra.id);
                  return (
                    <button
                      key={extra.id}
                      onClick={() => setSelectedExtras(prev => checked ? prev.filter(id => id !== extra.id) : [...prev, extra.id])}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all',
                        checked ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border bg-card hover:bg-accent'
                      )}
                    >
                      <Checkbox checked={checked} className="pointer-events-none" />
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{name}</p>
                        <p className="text-sm text-muted-foreground">+{extra.time_minutes}{t('minutes')} · €{Number(extra.price).toFixed(2)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Step 3: Date & Time */}
            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">{t('select_date_time')}</h2>

                <div className="space-y-1.5">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn('w-full justify-start text-left font-normal rounded-xl', !selectedDate && 'text-muted-foreground')}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, 'PPP') : t('scheduled_date')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={date => date < new Date()}
                        initialFocus
                        className={cn('p-3 pointer-events-auto')}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-1.5">
                  <Select value={selectedTime} onValueChange={setSelectedTime}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t('scheduled_time')} />
                    </SelectTrigger>
                    <SelectContent>
                      {timeSlots.map(slot => (
                        <SelectItem key={slot} value={slot}>{slot}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder={t('notes_placeholder')}
                    maxLength={500}
                    rows={3}
                    className="rounded-xl"
                  />
                </div>
              </div>
            )}

            {/* Step 4: Review */}
            {step === 4 && selectedPackage && selectedAddress && selectedDate && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">{t('booking_summary')}</h2>

                <div className="rounded-2xl border border-border bg-card divide-y divide-border">
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('address')}</p>
                    <p className="font-medium text-foreground">{selectedAddress.label}</p>
                    <p className="text-sm text-muted-foreground">{selectedAddress.street}, {selectedAddress.city}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('package')}</p>
                    <p className="font-medium text-foreground">{pkgName}</p>
                    <p className="text-sm text-muted-foreground">{t('package_includes')}</p>
                  </div>
                  {selectedExtras.length > 0 && (
                    <div className="p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('extras')}</p>
                      {filteredExtras.filter(e => selectedExtras.includes(e.id)).map(e => (
                        <p key={e.id} className="text-sm text-foreground">+ {language === 'pt' ? e.name_pt : e.name_en}</p>
                      ))}
                    </div>
                  )}
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('date_time')}</p>
                    <p className="font-medium text-foreground">{format(selectedDate, 'PPP')} · {selectedTime}</p>
                  </div>
                  {notes.trim() && (
                    <div className="p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('notes')}</p>
                      <p className="text-sm text-foreground">{notes}</p>
                    </div>
                  )}
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('total_time')}</p>
                      <p className="font-semibold text-foreground">{formatTime(totalTime())}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('total_price')}</p>
                      <p className="text-xl font-bold text-primary">€{totalPrice().toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-6 flex gap-3">
              {step > 0 && (
                <Button variant="outline" onClick={() => setStep(s => s - 1)} className="flex-1 rounded-xl">{t('back')}</Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button onClick={() => setStep(s => s + 1)} disabled={!canNext()} className="flex-1 gap-2 rounded-xl">
                  {t('next')} <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handlePost} disabled={posting} className="flex-1 gap-2 rounded-xl">
                  <Sparkles className="h-4 w-4" />
                  {posting ? t('posting') : t('post_to_market')}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerBook;
