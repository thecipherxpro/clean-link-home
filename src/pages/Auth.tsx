import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import LanguageToggle from '@/components/LanguageToggle';
import { Loader2, Home, Wrench, ArrowLeft, Check } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const REMEMBER_KEY = 'clinlix_remember_email';
type Role = 'customer' | 'provider';
type AuthTab = 'login' | 'signup';

const Auth = () => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [signupStep, setSignupStep] = useState(0);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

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

  // Redirect if already logged in
  useEffect(() => {
    if (!initialized) return;
    if (user && userRole) {
      navigate('/redirect', { replace: true });
    }
  }, [user, userRole, initialized, navigate]);

  // Load remembered email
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
    if (rememberMe) {
      localStorage.setItem(REMEMBER_KEY, loginEmail);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
    try {
      await signIn(loginEmail, loginPassword);
      navigate('/redirect');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: t('error'),
        description: err.message || (language === 'pt' ? 'Falha no login' : 'Login failed'),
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
      // Reset to login tab
      setTab('login');
      setSignupStep(0);
    } catch (err: any) {
      toast({ variant: 'destructive', title: t('error'), description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const totalSignupSteps = 3;

  // If in signup flow (step > 0), show signup steps
  if (tab === 'signup' && signupStep > 0) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        {/* Header with back + progress */}
        <div className="flex items-center gap-3 px-6 pt-12 pb-4">
          <button onClick={() => setSignupStep(signupStep - 1)} className="rounded-lg p-2 hover:bg-accent active:scale-95 transition-transform">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <div className="flex flex-1 gap-1.5">
            {Array.from({ length: totalSignupSteps }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors',
                  i < signupStep ? 'bg-primary' : 'bg-border'
                )}
              />
            ))}
          </div>
          <span className="text-xs text-muted-foreground">{t('step')} {signupStep} {t('of')} {totalSignupSteps}</span>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-12">
          <div className="mx-auto w-full max-w-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={signupStep}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.2 }}
              >
                {/* Step 1: Personal Info */}
                {signupStep === 1 && (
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
                      onClick={() => setSignupStep(2)}
                      disabled={!firstName || !lastName}
                    >
                      {t('next')}
                    </Button>
                  </>
                )}

                {/* Step 2: Account Info */}
                {signupStep === 2 && (
                  <>
                    <h2 className="mb-6 text-2xl font-bold text-foreground">{t('create_account')}</h2>
                    <div className="space-y-4">
                      <FloatingInput label={t('email')} type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} required autoComplete="email" />
                      <FloatingInput label={t('password')} type="password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} required autoComplete="new-password" />
                      <FloatingInput label={t('confirm_password')} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                    </div>
                    <Button
                      className="mt-8 w-full rounded-xl py-6 text-base font-semibold"
                      onClick={() => setSignupStep(3)}
                      disabled={!signupEmail || !signupPassword || !confirmPassword}
                    >
                      {t('next')}
                    </Button>
                  </>
                )}

                {/* Step 3: Review */}
                {signupStep === 3 && (
                  <>
                    <h2 className="mb-6 text-2xl font-bold text-foreground">{language === 'pt' ? 'Revise seus dados' : 'Review your details'}</h2>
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
                        <span className="text-sm font-medium text-foreground">{signupEmail}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">{t('country')}</span>
                        <span className="text-sm font-medium text-foreground">{country === 'PT' ? t('portugal') : t('canada')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">{language === 'pt' ? 'Perfil' : 'Role'}</span>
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
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  // Main auth screen with tabs
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-12 pb-4">
        <div className="flex items-center gap-2">
          <img src={clinlixLogo} alt="Clinlix" className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-2xl font-extrabold tracking-tight text-foreground">Clinlix</span>
        </div>
        <LanguageToggle />
      </div>

      {/* Tab Switcher */}
      <div className="mx-6 mt-2 mb-6 flex rounded-2xl bg-muted p-1">
        <button
          onClick={() => setTab('login')}
          className={cn(
            'flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all',
            tab === 'login'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground'
          )}
        >
          {t('login')}
        </button>
        <button
          onClick={() => { setTab('signup'); setSignupStep(0); }}
          className={cn(
            'flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all',
            tab === 'signup'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground'
          )}
        >
          {t('signup')}
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col px-6 pb-12">
        <div className="mx-auto w-full max-w-sm">
          <AnimatePresence mode="wait">
            {tab === 'login' ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="mb-2 text-3xl font-bold text-foreground">{t('welcome_back')}</h1>
                <p className="mb-8 text-muted-foreground">{language === 'pt' ? 'Entre na sua conta' : 'Sign in to your account'}</p>

                <form onSubmit={handleLogin} className="space-y-4">
                  <FloatingInput
                    label={t('email')}
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                  <FloatingInput
                    label={t('password')}
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />

                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(checked === true)}
                        className="rounded"
                      />
                      <span className="text-sm text-muted-foreground">
                        {language === 'pt' ? 'Lembrar-me' : 'Remember me'}
                      </span>
                    </label>
                    <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                      {t('forgot_password')}
                    </Link>
                  </div>

                  <Button type="submit" className="w-full rounded-xl py-6 text-base font-semibold" disabled={loading}>
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : t('login')}
                  </Button>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="signup-role"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="mb-2 text-3xl font-bold text-foreground">{t('create_account')}</h1>
                <p className="mb-8 text-muted-foreground">{t('select_role')}</p>

                <div className="space-y-3">
                  <button
                    onClick={() => { setRole('customer'); setSignupStep(1); }}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left transition-all active:scale-[0.98]',
                      'border-border bg-card hover:border-primary/50'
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
                    onClick={() => { setRole('provider'); setSignupStep(1); }}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left transition-all active:scale-[0.98]',
                      'border-border bg-card hover:border-primary/50'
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Auth;
