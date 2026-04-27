import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Loader2, Home, Wrench, ArrowLeft, Check, Eye, EyeOff } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useToast } from '@/hooks/use-toast';
import { cn, getErrorMessage } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { STORAGE_KEYS } from '@/lib/constants';

const REMEMBER_KEY = STORAGE_KEYS.REMEMBER_EMAIL;
type Role = 'customer' | 'provider';
type AuthTab = 'login' | 'signup';

/* ---------- Shared dark hero ---------- */
const DarkHero = ({
  title,
  subtitle,
  onBack,
  progress,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onBack?: () => void;
  progress?: { current: number; total: number };
}) => (
  <div
    className="relative px-6 pt-12 pb-8"
    style={{
      backgroundColor: '#0b0d17',
      backgroundImage:
        'radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.35) 50%, transparent 51%),' +
        'radial-gradient(1px 1px at 70% 20%, rgba(255,255,255,0.25) 50%, transparent 51%),' +
        'radial-gradient(1px 1px at 85% 60%, rgba(255,255,255,0.3) 50%, transparent 51%),' +
        'radial-gradient(1px 1px at 35% 75%, rgba(255,255,255,0.2) 50%, transparent 51%),' +
        'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),' +
        'linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
      backgroundSize: 'auto, auto, auto, auto, 40px 40px, 40px 40px',
    }}
  >
    <div className="flex items-center justify-between">
      {onBack ? (
        <button
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur active:scale-95 transition"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <img src={clinlixLogo} alt="Clinlix" className="h-7 w-7 rounded-md object-contain" />
          <span className="text-xl font-bold tracking-tight text-white">Clinlix</span>
        </div>
      )}
      {progress && (
        <span className="text-[12px] font-medium text-white/70">
          {progress.current} / {progress.total}
        </span>
      )}
    </div>

    {progress && (
      <div className="mt-5 flex gap-1.5">
        {Array.from({ length: progress.total }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              i < progress.current ? 'bg-[#5b8cff]' : 'bg-white/15'
            )}
          />
        ))}
      </div>
    )}

    <h1 className="mt-10 text-[36px] font-bold leading-[1.15] tracking-tight text-white">
      {title}
    </h1>
    {subtitle && <p className="mt-4 text-[15px] text-white/85">{subtitle}</p>}
  </div>
);

const Auth = () => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [signupStep, setSignupStep] = useState(0);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Signup fields
  const [role, setRole] = useState<Role | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<'PT' | 'CA'>('PT');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);

  const { signIn, signUp, user, role: userRole, initialized } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!initialized) return;
    if (user && userRole) navigate('/redirect', { replace: true });
  }, [user, userRole, initialized, navigate]);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setLoginEmail(saved);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (rememberMe) localStorage.setItem(REMEMBER_KEY, loginEmail);
    else localStorage.removeItem(REMEMBER_KEY);
    try {
      await signIn(loginEmail, loginPassword);
      navigate('/redirect');
    } catch (err: unknown) {
      toast({
        variant: 'destructive',
        title: t('error'),
        description: getErrorMessage(err) || (language === 'pt' ? 'Falha no login' : 'Login failed'),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (signupPassword !== confirmPassword) {
      toast({ variant: 'destructive', title: t('error'), description: language === 'pt' ? 'Palavras-passe não coincidem' : 'Passwords do not match' });
      return;
    }
    if (signupPassword.length < 6) {
      toast({ variant: 'destructive', title: t('error'), description: language === 'pt' ? 'Mínimo 6 caracteres' : 'Password must be at least 6 characters' });
      return;
    }
    setLoading(true);
    try {
      await signUp(signupEmail, signupPassword, {
        first_name: firstName,
        last_name: lastName,
        role: role!,
        phone,
        country,
      });
      toast({
        title: t('success'),
        description: language === 'pt' ? 'Conta criada! Verifique seu email.' : 'Account created! Please check your email.',
      });
      setTab('login');
      setSignupStep(0);
    } catch (err: unknown) {
      toast({ variant: 'destructive', title: t('error'), description: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const totalSignupSteps = 3;
  const primaryBtn =
    'flex h-[60px] w-full items-center justify-center rounded-2xl bg-[#3b6dff] text-[17px] font-semibold text-white shadow-[0_10px_28px_-10px_rgba(59,109,255,0.65)] transition-all active:scale-[0.98] disabled:opacity-60';

  /* ---------- Signup steps 1-3 ---------- */
  if (tab === 'signup' && signupStep > 0) {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-[#0b0d17]">
        <DarkHero
          onBack={() => setSignupStep(signupStep - 1)}
          progress={{ current: signupStep, total: totalSignupSteps }}
          title={
            signupStep === 1 ? (language === 'pt' ? <>Suas<br />informações</> : <>Your<br />Information</>)
            : signupStep === 2 ? (language === 'pt' ? <>Detalhes da<br />conta</> : <>Account<br />Details</>)
            : (language === 'pt' ? <>Revise e<br />confirme</> : <>Review &<br />Confirm</>)
          }
        />

        <div className="flex-1 bg-white px-6 pt-8 pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={signupStep}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2 }}
            >
              {signupStep === 1 && (
                <>
                  <div className="space-y-4">
                    <FloatingInput label={t('first_name')} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                    <FloatingInput label={t('last_name')} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                    <FloatingInput label={t('phone')} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    <div>
                      <label className="mb-2 block text-[13px] font-medium text-neutral-500">{t('country')}</label>
                      <div className="flex gap-3">
                        {(['PT', 'CA'] as const).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCountry(c)}
                            className={cn(
                              'flex flex-1 items-center justify-center gap-2 rounded-xl border-2 py-3 text-[14px] font-medium transition-all',
                              country === c ? 'border-[#3b6dff] bg-[#3b6dff]/5 text-[#3b6dff]' : 'border-neutral-200 bg-white text-neutral-500'
                            )}
                          >
                            {country === c && <Check className="h-4 w-4" />}
                            {c === 'PT' ? t('portugal') : t('canada')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button className={cn(primaryBtn, 'mt-8')} onClick={() => setSignupStep(2)} disabled={!firstName || !lastName}>
                    {t('next')}
                  </button>
                </>
              )}

              {signupStep === 2 && (
                <>
                  <div className="space-y-4">
                    <FloatingInput label={t('email')} type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} required autoComplete="email" />
                    <FloatingInput label={t('password')} type="password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} required autoComplete="new-password" />
                    <FloatingInput label={t('confirm_password')} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                  </div>
                  <button
                    className={cn(primaryBtn, 'mt-8')}
                    onClick={() => setSignupStep(3)}
                    disabled={!signupEmail || !signupPassword || !confirmPassword}
                  >
                    {t('next')}
                  </button>
                </>
              )}

              {signupStep === 3 && (
                <>
                  <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
                    {[
                      [t('first_name'), firstName],
                      [t('last_name'), lastName],
                      [t('email'), signupEmail],
                      [t('country'), country === 'PT' ? t('portugal') : t('canada')],
                      [language === 'pt' ? 'Perfil' : 'Role', role === 'customer' ? t('customer') : t('provider')],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="text-[14px] text-neutral-500">{k}</span>
                        <span className="text-[14px] font-medium text-neutral-900">{v}</span>
                      </div>
                    ))}
                  </div>
                  <button className={cn(primaryBtn, 'mt-8')} onClick={handleSignup} disabled={loading}>
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : t('signup')}
                  </button>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    );
  }

  /* ---------- Main: login or role select ---------- */
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#0b0d17]">
      <DarkHero
        title={
          tab === 'login'
            ? (language === 'pt' ? <>Entre na sua<br />Conta</> : <>Sign in to your<br />Account</>)
            : (language === 'pt' ? <>Crie sua<br />Conta</> : <>Create your<br />Account</>)
        }
        subtitle={
          tab === 'login' ? (
            <>
              {language === 'pt' ? 'Não tem uma conta?' : "Don't have an account?"}{' '}
              <button
                onClick={() => { setTab('signup'); setSignupStep(0); }}
                className="font-semibold text-[#5b8cff] underline underline-offset-4"
              >
                {language === 'pt' ? 'Cadastre-se' : 'Sign Up'}
              </button>
            </>
          ) : (
            <>
              {language === 'pt' ? 'Já tem uma conta?' : 'Already have an account?'}{' '}
              <button
                onClick={() => setTab('login')}
                className="font-semibold text-[#5b8cff] underline underline-offset-4"
              >
                {language === 'pt' ? 'Entrar' : 'Sign In'}
              </button>
            </>
          )
        }
      />

      <div className="flex-1 bg-white px-6 pt-8 pb-10">
        <AnimatePresence mode="wait">
          {tab === 'login' ? (
            <motion.form
              key="login"
              onSubmit={handleLogin}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="space-y-2">
                <label className="text-[15px] text-neutral-500">{t('email')}</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-[18px] text-[15px] text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:border-[#3b6dff]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[15px] text-neutral-500">{t('password')}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-[18px] pr-12 text-[15px] text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:border-[#3b6dff]"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-neutral-400"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={rememberMe}
                    onClick={() => setRememberMe((v) => !v)}
                    className={cn(
                      'h-[22px] w-[22px] rounded border-2 transition-colors flex items-center justify-center',
                      rememberMe ? 'bg-[#3b6dff] border-[#3b6dff]' : 'bg-white border-neutral-300'
                    )}
                  >
                    {rememberMe && (
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                  <span className="text-[15px] text-neutral-600">
                    {language === 'pt' ? 'Lembrar-me' : 'Remember me'}
                  </span>
                </label>
                <Link to="/forgot-password" className="text-[15px] font-semibold text-[#3b6dff]">
                  {language === 'pt' ? 'Esqueceu a senha?' : 'Forgot Password ?'}
                </Link>
              </div>

              <button type="submit" disabled={loading} className={cn(primaryBtn, 'mt-6')}>
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (language === 'pt' ? 'Entrar' : 'Log In')}
              </button>

              <p className="mt-10 text-center text-[13px] leading-relaxed text-neutral-500">
                {language === 'pt' ? (
                  <>Ao entrar, você concorda com os <span className="font-semibold text-neutral-800">Termos de Serviço</span> e <span className="font-semibold text-neutral-800">Política de Privacidade</span></>
                ) : (
                  <>By signing up, you agree to the <span className="font-semibold text-neutral-800">Terms of Service</span> and <span className="font-semibold text-neutral-800">Data Processing Agreement</span></>
                )}
              </p>
            </motion.form>
          ) : (
            <motion.div
              key="signup-role"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <p className="mb-5 text-[15px] text-neutral-500">{t('select_role')}</p>

              <div className="space-y-3">
                <button
                  onClick={() => { setRole('customer'); setSignupStep(1); }}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-neutral-200 bg-white p-5 text-left transition-all active:scale-[0.98] hover:border-[#3b6dff]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3b6dff]/10">
                    <Home className="h-6 w-6 text-[#3b6dff]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-neutral-900">{t('customer')}</p>
                    <p className="text-[13px] text-neutral-500">{t('customer_desc')}</p>
                  </div>
                </button>

                <button
                  onClick={() => { setRole('provider'); setSignupStep(1); }}
                  className="flex w-full items-center gap-4 rounded-2xl border-2 border-neutral-200 bg-white p-5 text-left transition-all active:scale-[0.98] hover:border-[#3b6dff]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3b6dff]/10">
                    <Wrench className="h-6 w-6 text-[#3b6dff]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-neutral-900">{t('provider')}</p>
                    <p className="text-[13px] text-neutral-500">{t('provider_desc')}</p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Auth;
