import { getErrorMessage } from '@/lib/utils';
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Mail, Lock, Eye, EyeOff, Fingerprint } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils';

const REMEMBER_KEY = 'clinlix_remember_email';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const { signIn } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (rememberMe) {
      localStorage.setItem(REMEMBER_KEY, email);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }

    try {
      await signIn(email, password);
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

  const emailActive = emailFocused || email !== '';
  const passwordActive = passwordFocused || password !== '';

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 pt-14 pb-2">
        <img src={clinlixLogo} alt="Clinlix" className="h-12 w-12 rounded-2xl object-contain" />
        <span className="text-2xl font-extrabold tracking-tight text-foreground">Clinlix</span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-center px-6 pb-10">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="mb-1 text-3xl font-bold text-foreground">{t('welcome_back')}</h1>
          <p className="mb-8 text-muted-foreground">
            {language === 'pt' ? 'Faça login na sua conta para continuar.' : 'Sign in to your account to continue.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email field */}
            <div className="relative">
              <div
                className={cn(
                  'flex items-center gap-3 rounded-2xl bg-muted/60 px-4 transition-all duration-200',
                  emailFocused && 'ring-2 ring-foreground'
                )}
              >
                <Mail className="h-5 w-5 shrink-0 text-muted-foreground/60" />
                <div className="relative flex-1 py-1">
                  <label
                    className={cn(
                      'pointer-events-none absolute left-0 transition-all duration-200 text-muted-foreground',
                      emailActive
                        ? 'top-1.5 text-[11px] font-medium'
                        : 'top-1/2 -translate-y-1/2 text-base'
                    )}
                  >
                    {language === 'pt' ? 'Endereço de email' : 'Email address'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    required
                    autoComplete="email"
                    className="w-full bg-transparent pt-5 pb-2 text-base text-foreground outline-none placeholder:text-transparent"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Password field */}
            <div className="relative">
              <div
                className={cn(
                  'flex items-center gap-3 rounded-2xl bg-muted/60 px-4 transition-all duration-200',
                  passwordFocused && 'ring-2 ring-foreground'
                )}
              >
                <Lock className="h-5 w-5 shrink-0 text-muted-foreground/60" />
                <div className="relative flex-1 py-1">
                  <label
                    className={cn(
                      'pointer-events-none absolute left-0 transition-all duration-200 text-muted-foreground',
                      passwordActive
                        ? 'top-1.5 text-[11px] font-medium'
                        : 'top-1/2 -translate-y-1/2 text-base'
                    )}
                  >
                    {t('password')}
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    required
                    autoComplete="current-password"
                    className="w-full bg-transparent pt-5 pb-2 text-base text-foreground outline-none"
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
              </div>
            </div>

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

          {/* Create Account */}
          <p className="text-center text-sm text-muted-foreground">
            {language === 'pt' ? 'Não tem uma conta?' : "Don't have an account?"}{' '}
            <Link to="/signup" className="font-bold text-foreground">
              {language === 'pt' ? 'Criar Conta' : 'Create Account'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
