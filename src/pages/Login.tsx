import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import clinlixLogo from '@/assets/clinlix-logo.png';
import LanguageToggle from '@/components/LanguageToggle';
import { cn, getErrorMessage } from '@/lib/utils';
import { STORAGE_KEYS } from '@/lib/constants';

const REMEMBER_KEY = STORAGE_KEYS.REMEMBER_EMAIL;

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    if (rememberMe) localStorage.setItem(REMEMBER_KEY, email);
    else localStorage.removeItem(REMEMBER_KEY);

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

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#0b0d17]">
      {/* Dark hero */}
      <div
        className="relative px-6 pt-12 pb-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 10%, rgba(255,255,255,0.06) 0%, transparent 40%), radial-gradient(circle at 80% 30%, rgba(99,102,241,0.18) 0%, transparent 50%), linear-gradient(180deg, #0b0d17 0%, #0f1226 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={clinlixLogo} alt="Clinlix" className="h-9 w-9 rounded-xl object-contain" />
            <span className="text-xl font-extrabold tracking-tight text-white">Clinlix</span>
          </div>
          <div className="[&_button]:!text-white/80 [&_button]:!bg-white/10 [&_button]:!border-white/15">
            <LanguageToggle />
          </div>
        </div>

        <h1 className="mt-10 text-[40px] font-bold leading-[1.05] tracking-tight text-white">
          {language === 'pt' ? (
            <>Entre na sua<br />Conta</>
          ) : (
            <>Sign in to your<br />Account</>
          )}
        </h1>
        <p className="mt-5 text-[15px] text-white/70">
          {language === 'pt' ? 'Não tem uma conta?' : "Don't have an account?"}{' '}
          <Link to="/signup" className="font-semibold text-[#5b8cff] underline underline-offset-4">
            {language === 'pt' ? 'Cadastre-se' : 'Sign Up'}
          </Link>
        </p>
      </div>

      {/* White sheet */}
      <div className="flex-1 -mt-6 rounded-t-[28px] bg-background px-6 pt-8 pb-10">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">{t('email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full rounded-xl border border-border bg-background px-4 py-4 text-base text-foreground outline-none transition-colors focus:border-primary"
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">{t('password')}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full rounded-xl border border-border bg-background px-4 py-4 pr-12 text-base text-foreground outline-none transition-colors focus:border-primary"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-muted-foreground"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Remember + Forgot */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <Checkbox
                checked={rememberMe}
                onCheckedChange={(c) => setRememberMe(c === true)}
                className="h-5 w-5 rounded border-muted-foreground/40"
              />
              <span className="text-sm text-muted-foreground">
                {language === 'pt' ? 'Lembrar-me' : 'Remember me'}
              </span>
            </label>
            <Link to="/forgot-password" className="text-sm font-semibold text-[#3b6dff]">
              {language === 'pt' ? 'Esqueceu a senha?' : 'Forgot Password?'}
            </Link>
          </div>

          {/* Login button */}
          <button
            type="submit"
            disabled={loading}
            className={cn(
              'mt-4 flex h-[58px] w-full items-center justify-center rounded-2xl bg-[#3b6dff] text-base font-semibold text-white shadow-[0_8px_24px_-8px_rgba(59,109,255,0.6)] transition-all active:scale-[0.98]',
              loading && 'opacity-70'
            )}
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : t('login')}
          </button>
        </form>

        <p className="mt-10 text-center text-xs leading-relaxed text-muted-foreground">
          {language === 'pt' ? (
            <>Ao entrar, você concorda com os <span className="font-semibold text-foreground">Termos de Serviço</span> e <span className="font-semibold text-foreground">Política de Privacidade</span></>
          ) : (
            <>By signing in, you agree to the <span className="font-semibold text-foreground">Terms of Service</span> and <span className="font-semibold text-foreground">Privacy Policy</span></>
          )}
        </p>
      </div>
    </div>
  );
};

export default Login;
