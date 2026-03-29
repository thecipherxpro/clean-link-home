import { getErrorMessage } from '@/lib/utils';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import LanguageToggle from '@/components/LanguageToggle';
import { Loader2, Home, Wrench, ArrowLeft, Check } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils';

type Role = 'customer' | 'provider';

const Signup = () => {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<'PT' | 'CA'>('PT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { signUp } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const totalSteps = 3;

  const handleSignup = async () => {
    if (password !== confirmPassword) {
      toast({ variant: 'destructive', title: 'Error', description: 'Passwords do not match' });
      return;
    }
    if (password.length < 6) {
      toast({ variant: 'destructive', title: 'Error', description: 'Password must be at least 6 characters' });
      return;
    }
    setLoading(true);
    try {
      await signUp(email, password, {
        first_name: firstName,
        last_name: lastName,
        role: role!,
        phone,
        country,
      });
      navigate('/');
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: 'Error', description: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  // Step 0: Role selection
  if (step === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <div className="flex items-center justify-between px-6 pt-12 pb-4">
          <div className="flex items-center gap-2">
            <img src={clinlixLogo} alt="Clinlix" className="h-10 w-10 rounded-xl object-contain" />
            <span className="text-2xl font-extrabold tracking-tight text-foreground">Clinlix</span>
          </div>
          <LanguageToggle />
        </div>

        <div className="flex flex-1 flex-col justify-center px-6 pb-12">
          <div className="mx-auto w-full max-w-sm">
            <h1 className="mb-2 text-3xl font-bold text-foreground">{t('create_account')}</h1>
            <p className="mb-8 text-muted-foreground">{t('select_role')}</p>

            <div className="space-y-3">
              <button
                onClick={() => { setRole('customer'); setStep(1); }}
                className={cn(
                  'flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left transition-all',
                  role === 'customer' ? 'border-primary bg-secondary' : 'border-border bg-card hover:border-primary/50'
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Home className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{t('customer')}</p>
                  <p className="text-sm text-muted-foreground">{t('customer_desc')}</p>
                </div>
              </button>

              <button
                onClick={() => { setRole('provider'); setStep(1); }}
                className={cn(
                  'flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left transition-all',
                  role === 'provider' ? 'border-primary bg-secondary' : 'border-border bg-card hover:border-primary/50'
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Wrench className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{t('provider')}</p>
                  <p className="text-sm text-muted-foreground">{t('provider_desc')}</p>
                </div>
              </button>
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {t('have_account')}{' '}
              <Link to="/login" className="font-semibold text-primary hover:underline">{t('login')}</Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header with back + progress */}
      <div className="flex items-center gap-3 px-6 pt-12 pb-4">
        <button onClick={() => setStep(step - 1)} className="rounded-lg p-2 hover:bg-accent">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <div className="flex flex-1 gap-1.5">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors',
                i < step ? 'bg-primary' : 'bg-border'
              )}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">{t('step')} {step} {t('of')} {totalSteps}</span>
      </div>

      <div className="flex flex-1 flex-col px-6 pb-12">
        <div className="mx-auto w-full max-w-sm">
          {/* Step 1: Personal Info */}
          {step === 1 && (
            <>
              <h2 className="mb-6 text-2xl font-bold text-foreground">{t('personal_info')}</h2>
              <div className="space-y-4">
                <FloatingInput label={t('first_name')} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                <FloatingInput label={t('last_name')} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                <FloatingInput label={t('phone')} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">{t('country')}</label>
                  <div className="flex gap-3">
                    {(['PT', 'CA'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCountry(c)}
                        className={cn(
                          'flex flex-1 items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-medium transition-all',
                          country === c ? 'border-primary bg-secondary text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/50'
                        )}
                      >
                        {country === c && <Check className="h-4 w-4" />}
                        {c === 'PT' ? t('portugal') : t('canada')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Button
                className="mt-8 w-full rounded-xl py-6 text-base font-semibold"
                onClick={() => setStep(2)}
                disabled={!firstName || !lastName}
              >
                {t('next')}
              </Button>
            </>
          )}

          {/* Step 2: Account Info */}
          {step === 2 && (
            <>
              <h2 className="mb-6 text-2xl font-bold text-foreground">{t('create_account')}</h2>
              <div className="space-y-4">
                <FloatingInput label={t('email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                <FloatingInput label={t('password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
                <FloatingInput label={t('confirm_password')} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              </div>
              <Button
                className="mt-8 w-full rounded-xl py-6 text-base font-semibold"
                onClick={() => setStep(3)}
                disabled={!email || !password || !confirmPassword}
              >
                {t('next')}
              </Button>
            </>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <>
              <h2 className="mb-6 text-2xl font-bold text-foreground">{t('review_booking')}</h2>
              <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">{t('first_name')}</span>
                  <span className="text-sm font-medium text-foreground">{firstName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">{t('last_name')}</span>
                  <span className="text-sm font-medium text-foreground">{lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">{t('email')}</span>
                  <span className="text-sm font-medium text-foreground">{email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">{t('country')}</span>
                  <span className="text-sm font-medium text-foreground">{country === 'PT' ? t('portugal') : t('canada')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Role</span>
                  <span className="text-sm font-medium text-foreground">{role === 'customer' ? t('customer') : t('provider')}</span>
                </div>
              </div>
              <Button
                className="mt-8 w-full rounded-xl py-6 text-base font-semibold"
                onClick={handleSignup}
                disabled={loading}
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : t('signup')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Signup;
