import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import clinlixLogo from '@/assets/clinlix-logo.png';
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
      {/* Dark hero — ~38% of viewport, ends with clean horizontal cut */}
      <div
        className="relative px-6 pt-14 pb-8"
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
        <div className="flex items-center gap-2">
          <img src={clinlixLogo} alt="Clinlix" className="h-7 w-7 rounded-md object-contain" />
          <span className="text-xl font-bold tracking-tight text-white">Clinlix</span>
        </div>

        <h1 className="mt-12 text-[36px] font-bold leading-[1.15] tracking-tight text-white">
          {language === 'pt' ? (
            <>Entre na sua<br />Conta</>
          ) : (
            <>Sign in to your<br />Account</>
          )}
        </h1>
        <p className="mt-5 text-[15px] text-white/85">
          {language === 'pt' ? 'Não tem uma conta?' : "Don't have an account?"}{' '}
          <Link to="/signup" className="font-semibold text-[#5b8cff] underline underline-offset-4">
            {language === 'pt' ? 'Cadastre-se' : 'Sign Up'}
          </Link>
        </p>
      </div>

      {/* White sheet */}
      <div className="flex-1 bg-white px-6 pt-8 pb-10">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div className="space-y-2">
            <label className="text-[15px] text-neutral-500">{t('email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-[18px] text-[15px] text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:border-[#3b6dff]"
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="text-[15px] text-neutral-500">{t('password')}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          {/* Remember + Forgot */}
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

          {/* Login button */}
          <button
            type="submit"
            disabled={loading}
            className={cn(
              'mt-6 flex h-[60px] w-full items-center justify-center rounded-2xl bg-[#3b6dff] text-[17px] font-semibold text-white shadow-[0_10px_28px_-10px_rgba(59,109,255,0.65)] transition-all active:scale-[0.98]',
              loading && 'opacity-70'
            )}
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (language === 'pt' ? 'Entrar' : 'Log In')}
          </button>
        </form>

        <p className="mt-12 text-center text-[13px] leading-relaxed text-neutral-500">
          {language === 'pt' ? (
            <>Ao entrar, você concorda com os <span className="font-semibold text-neutral-800">Termos de Serviço</span> e <span className="font-semibold text-neutral-800">Política de Privacidade</span></>
          ) : (
            <>By signing up, you agree to the <span className="font-semibold text-neutral-800">Terms of Service</span> and <span className="font-semibold text-neutral-800">Data Processing Agreement</span></>
          )}
        </p>
      </div>
    </div>
  );
};

export default Login;
