import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FloatingInput } from '@/components/ui/FloatingInput';
import LanguageToggle from '@/components/LanguageToggle';
import { Loader2, Home, Wrench, ArrowLeft, Check } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useToast } from '@/hooks/use-toast';
import { cn, getErrorMessage } from '@/lib/utils';

type Role = 'customer' | 'provider';

const DarkHero = ({
  title,
  subtitle,
  rightSlot,
  leftSlot,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  rightSlot?: React.ReactNode;
  leftSlot?: React.ReactNode;
}) => (
  <div
    className="relative px-6 pt-12 pb-10"
    style={{
      backgroundImage:
        'radial-gradient(circle at 20% 10%, rgba(255,255,255,0.06) 0%, transparent 40%), radial-gradient(circle at 80% 30%, rgba(99,102,241,0.18) 0%, transparent 50%), linear-gradient(180deg, #0b0d17 0%, #0f1226 100%)',
    }}
  >
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {leftSlot ?? (
          <>
            <img src={clinlixLogo} alt="Clinlix" className="h-9 w-9 rounded-xl object-contain" />
            <span className="text-xl font-extrabold tracking-tight text-white">Clinlix</span>
          </>
        )}
      </div>
      {rightSlot ?? (
        <div className="[&_button]:!text-white/80 [&_button]:!bg-white/10 [&_button]:!border-white/15">
          <LanguageToggle />
        </div>
      )}
    </div>
    <h1 className="mt-10 text-[36px] font-bold leading-[1.05] tracking-tight text-white">{title}</h1>
    {subtitle && <p className="mt-5 text-[15px] text-white/70">{subtitle}</p>}
  </div>
);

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
  const { t, language } = useLanguage();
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

  const primaryBtn =
    'flex h-[58px] w-full items-center justify-center rounded-2xl bg-[#3b6dff] text-base font-semibold text-white shadow-[0_8px_24px_-8px_rgba(59,109,255,0.6)] transition-all active:scale-[0.98] disabled:opacity-50';

  // Step 0: Role selection
  if (step === 0) {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-[#0b0d17]">
        <DarkHero
          title={
            language === 'pt' ? (
              <>Crie sua<br />Conta</>
            ) : (
              <>Create your<br />Account</>
            )
          }
          subtitle={
            <>
              {language === 'pt' ? 'Já tem uma conta?' : 'Already have an account?'}{' '}
              <Link to="/login" className="font-semibold text-[#5b8cff] underline underline-offset-4">
                {language === 'pt' ? 'Entrar' : 'Log In'}
              </Link>
            </>
          }
        />

        <div className="flex-1 -mt-6 rounded-t-[28px] bg-background px-6 pt-8 pb-10">
          <p className="mb-5 text-sm font-medium text-muted-foreground">{t('select_role')}</p>
          <div className="space-y-3">
            <button
              onClick={() => { setRole('customer'); setStep(1); }}
              className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-5 text-left transition-all active:scale-[0.99]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3b6dff]/10">
                <Home className="h-6 w-6 text-[#3b6dff]" />
              </div>
              <div>
                <p className="font-semibold text-foreground">{t('customer')}</p>
                <p className="text-sm text-muted-foreground">{t('customer_desc')}</p>
              </div>
            </button>

            <button
              onClick={() => { setRole('provider'); setStep(1); }}
              className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-5 text-left transition-all active:scale-[0.99]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3b6dff]/10">
                <Wrench className="h-6 w-6 text-[#3b6dff]" />
              </div>
              <div>
                <p className="font-semibold text-foreground">{t('provider')}</p>
                <p className="text-sm text-muted-foreground">{t('provider_desc')}</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const headerTitle =
    step === 1
      ? (language === 'pt' ? <>Conte-nos<br />sobre você</> : <>Tell us<br />about you</>)
      : step === 2
        ? (language === 'pt' ? <>Detalhes da<br />Conta</> : <>Account<br />Details</>)
        : (language === 'pt' ? <>Revise e<br />Confirme</> : <>Review &<br />Confirm</>);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#0b0d17]">
      <DarkHero
        leftSlot={
          <>
            <button
              onClick={() => setStep(step - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <span className="ml-2 text-sm text-white/70">{t('step')} {step} {t('of')} {totalSteps}</span>
          </>
        }
        rightSlot={
          <div className="flex w-32 gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={cn('h-1.5 flex-1 rounded-full', i < step ? 'bg-[#5b8cff]' : 'bg-white/15')}
              />
            ))}
          </div>
        }
        title={headerTitle}
      />

      <div className="flex-1 -mt-6 rounded-t-[28px] bg-background px-6 pt-8 pb-10">
        {step === 1 && (
          <>
            <div className="space-y-5">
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
                        country === c ? 'border-[#3b6dff] bg-[#3b6dff]/5 text-[#3b6dff]' : 'border-border bg-card text-muted-foreground'
                      )}
                    >
                      {country === c && <Check className="h-4 w-4" />}
                      {c === 'PT' ? t('portugal') : t('canada')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              className={cn(primaryBtn, 'mt-8')}
              onClick={() => setStep(2)}
              disabled={!firstName || !lastName}
            >
              {t('next')}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="space-y-5">
              <FloatingInput label={t('email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              <FloatingInput label={t('password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
              <FloatingInput label={t('confirm_password')} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>
            <button
              className={cn(primaryBtn, 'mt-8')}
              onClick={() => setStep(3)}
              disabled={!email || !password || !confirmPassword}
            >
              {t('next')}
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
              {[
                [t('first_name'), firstName],
                [t('last_name'), lastName],
                [t('email'), email],
                [t('country'), country === 'PT' ? t('portugal') : t('canada')],
                ['Role', role === 'customer' ? t('customer') : t('provider')],
              ].map(([k, v]) => (
                <div key={k as string} className="flex justify-between">
                  <span className="text-sm text-muted-foreground">{k}</span>
                  <span className="text-sm font-medium text-foreground">{v}</span>
                </div>
              ))}
            </div>
            <button
              className={cn(primaryBtn, 'mt-8')}
              onClick={handleSignup}
              disabled={loading}
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : t('signup')}
            </button>
          </>
        )}

        <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
          {language === 'pt' ? (
            <>Ao se cadastrar, você concorda com os <span className="font-semibold text-foreground">Termos de Serviço</span> e <span className="font-semibold text-foreground">Política de Privacidade</span></>
          ) : (
            <>By signing up, you agree to the <span className="font-semibold text-foreground">Terms of Service</span> and <span className="font-semibold text-foreground">Privacy Policy</span></>
          )}
        </p>
      </div>
    </div>
  );
};

export default Signup;
