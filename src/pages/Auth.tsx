import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Home, Wrench, ArrowLeft, Check, Mail, Lock, Eye, EyeOff, Fingerprint, Shield, UserRound, Briefcase } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { supabase } from '@/integrations/supabase/client';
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
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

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
    if (user && userRole) {
      navigate('/redirect', { replace: true });
    }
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
      setTab('login');
      setSignupStep(0);
    } catch (err: any) {
      toast({ variant: 'destructive', title: t('error'), description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const totalSignupSteps = 3;
  const emailActive = emailFocused || loginEmail !== '';
  const passwordActive = passwordFocused || loginPassword !== '';

  // Signup steps (unchanged)
  if (tab === 'signup' && signupStep > 0) {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-background">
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
                      className="mt-8 w-full rounded-2xl py-7 text-base font-bold bg-foreground text-background hover:bg-foreground/90 shadow-none"
                      onClick={() => setSignupStep(2)}
                      disabled={!firstName || !lastName}
                    >
                      {t('next')}
                    </Button>
                  </>
                )}

                {signupStep === 2 && (
                  <>
                    <h2 className="mb-6 text-2xl font-bold text-foreground">{t('create_account')}</h2>
                    <div className="space-y-4">
                      <FloatingInput label={t('email')} type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} required autoComplete="email" />
                      <FloatingInput label={t('password')} type="password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} required autoComplete="new-password" />
                      <FloatingInput label={t('confirm_password')} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                    </div>
                    <Button
                      className="mt-8 w-full rounded-2xl py-7 text-base font-bold bg-foreground text-background hover:bg-foreground/90 shadow-none"
                      onClick={() => setSignupStep(3)}
                      disabled={!signupEmail || !signupPassword || !confirmPassword}
                    >
                      {t('next')}
                    </Button>
                  </>
                )}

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
                      className="mt-8 w-full rounded-2xl py-7 text-base font-bold bg-foreground text-background hover:bg-foreground/90 shadow-none"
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

  // Main auth screen
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 pt-14 pb-2">
        <img src={clinlixLogo} alt="Clinlix" className="h-12 w-12 rounded-2xl object-contain" />
        <span className="text-2xl font-extrabold tracking-tight text-foreground">Clinlix</span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col px-6 pb-10">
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
                <h1 className="mb-1 mt-6 text-3xl font-bold text-foreground">{t('welcome_back')}</h1>
                <p className="mb-8 text-muted-foreground">
                  {language === 'pt' ? 'Faça login na sua conta para continuar.' : 'Sign in to your account to continue.'}
                </p>

                <form onSubmit={handleLogin} className="space-y-4">
                  {/* Email field */}
                  <fieldset
                    className={cn(
                      'relative flex items-center gap-3 rounded-2xl px-4 transition-all duration-200 min-h-[60px] m-0',
                      emailActive
                        ? 'border-[2.5px] border-foreground bg-background'
                        : 'border-2 border-transparent bg-muted/60'
                    )}
                  >
                    {emailActive && (
                      <legend className="ml-2 px-1.5 text-[13px] font-semibold text-foreground">
                        {language === 'pt' ? 'Endereço de email' : 'Email address'}
                      </legend>
                    )}
                    <Mail className="h-5 w-5 shrink-0 text-muted-foreground/60" />
                    <div className="relative flex-1 flex items-center">
                      {!emailActive && (
                        <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-base text-muted-foreground">
                          {language === 'pt' ? 'Endereço de email' : 'Email address'}
                        </span>
                      )}
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        onFocus={() => setEmailFocused(true)}
                        onBlur={() => setEmailFocused(false)}
                        required
                        autoComplete="email"
                        placeholder={emailActive ? 'you@example.com' : ''}
                        className="w-full bg-transparent text-base text-foreground outline-none py-2 placeholder:text-muted-foreground/50"
                      />
                    </div>
                  </fieldset>

                  {/* Password field */}
                  <fieldset
                    className={cn(
                      'relative flex items-center gap-3 rounded-2xl px-4 transition-all duration-200 min-h-[60px] m-0',
                      passwordActive
                        ? 'border-[2.5px] border-foreground bg-background'
                        : 'border-2 border-transparent bg-muted/60'
                    )}
                  >
                    {passwordActive && (
                      <legend className="ml-2 px-1.5 text-[13px] font-semibold text-foreground">
                        {t('password')}
                      </legend>
                    )}
                    <Lock className="h-5 w-5 shrink-0 text-muted-foreground/60" />
                    <div className="relative flex-1 flex items-center">
                      {!passwordActive && (
                        <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-base text-muted-foreground">
                          {t('password')}
                        </span>
                      )}
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        onFocus={() => setPasswordFocused(true)}
                        onBlur={() => setPasswordFocused(false)}
                        required
                        autoComplete="current-password"
                        className="w-full bg-transparent text-base text-foreground outline-none py-2"
                      />
                    </div>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword((v) => !v)}
                      className="shrink-0 p-1 text-muted-foreground/60 hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </fieldset>

                  {/* Remember me + Forgot */}
                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <Checkbox
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(checked === true)}
                        className="rounded border-muted-foreground/40 h-5 w-5"
                      />
                      <span className="text-sm text-muted-foreground">
                        {language === 'pt' ? 'Lembrar-me' : 'Remember me'}
                      </span>
                    </label>
                    <Link to="/forgot-password" className="text-sm font-bold text-foreground">
                      {language === 'pt' ? 'Esqueceu a senha?' : 'Forgot password?'}
                    </Link>
                  </div>

                  {/* Sign In + Biometric */}
                  <div className="flex items-center gap-3 pt-3">
                    <Button
                      type="submit"
                      disabled={loading}
                      className="flex-1 rounded-2xl py-7 text-base font-bold bg-foreground text-background hover:bg-foreground/90 shadow-none"
                    >
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (language === 'pt' ? 'Entrar' : 'Sign In')}
                    </Button>
                    <button
                      type="button"
                      className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-2xl border-2 border-border bg-background transition-colors hover:bg-muted"
                    >
                      <Fingerprint className="h-7 w-7 text-muted-foreground" />
                    </button>
                  </div>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-4 py-6">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-sm text-muted-foreground">{language === 'pt' ? 'ou' : 'or'}</span>
                  <div className="h-px flex-1 bg-border" />
                </div>

                {/* Google Sign In */}
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      const { lovable } = await import('@/integrations/lovable/index');
                      const result = await lovable.auth.signInWithOAuth('google', {
                        redirect_uri: window.location.origin,
                      });
                      if (result?.error) {
                        toast({
                          variant: 'destructive',
                          title: t('error'),
                          description: result.error.message || 'Google sign-in failed',
                        });
                      }
                    } catch (err: any) {
                      toast({
                        variant: 'destructive',
                        title: t('error'),
                        description: err.message || 'Google sign-in failed',
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="w-full rounded-2xl py-7 text-base font-medium border-2 border-border bg-background hover:bg-muted shadow-none gap-3 mb-4"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  {language === 'pt' ? 'Continuar com Google' : 'Continue with Google'}
                </Button>

                {/* Demo Accounts */}
                <div className="flex items-center gap-4 py-4">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Demo</span>
                  <div className="h-px flex-1 bg-border" />
                </div>

                <div className="flex gap-2 mb-6">
                  {([
                    { role: 'admin', email: 'demo-admin@clinlix.com', icon: Shield, label: 'Admin' },
                    { role: 'customer', email: 'demo-customer@clinlix.com', icon: UserRound, label: language === 'pt' ? 'Cliente' : 'Customer' },
                    { role: 'provider', email: 'demo-provider@clinlix.com', icon: Briefcase, label: language === 'pt' ? 'Prestador' : 'Provider' },
                  ] as const).map((demo) => (
                    <button
                      key={demo.role}
                      type="button"
                      disabled={loading}
                      onClick={async () => {
                        setLoading(true);
                        try {
                          // Seed demo data first (idempotent)
                          await supabase.functions.invoke('seed-demo');
                          await signIn(demo.email, 'demo1234');
                          navigate('/redirect');
                        } catch (err: any) {
                          toast({
                            variant: 'destructive',
                            title: t('error'),
                            description: err.message || 'Demo login failed',
                          });
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="flex-1 flex flex-col items-center gap-1.5 rounded-2xl border-2 border-border bg-card py-3 text-muted-foreground transition-all active:scale-[0.97] hover:border-primary/40 hover:bg-accent disabled:opacity-50"
                    >
                      <demo.icon className="h-5 w-5" />
                      <span className="text-[11px] font-bold">{demo.label}</span>
                    </button>
                  ))}
                </div>

                {/* Create Account */}
                <p className="text-center text-sm text-muted-foreground">
                  {language === 'pt' ? 'Não tem uma conta?' : "Don't have an account?"}{' '}
                  <button onClick={() => { setTab('signup'); setSignupStep(0); }} className="font-bold text-foreground">
                    {language === 'pt' ? 'Criar Conta' : 'Create Account'}
                  </button>
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="signup-role"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="mb-2 mt-6 text-3xl font-bold text-foreground">{t('create_account')}</h1>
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

                {/* Back to login */}
                <div className="flex items-center gap-4 py-6">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-sm text-muted-foreground">{language === 'pt' ? 'ou' : 'or'}</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <p className="text-center text-sm text-muted-foreground">
                  {language === 'pt' ? 'Já tem uma conta?' : 'Already have an account?'}{' '}
                  <button onClick={() => setTab('login')} className="font-bold text-foreground">
                    {language === 'pt' ? 'Entrar' : 'Sign In'}
                  </button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Auth;
