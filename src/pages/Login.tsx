import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import LanguageToggle from '@/components/LanguageToggle';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import clinlixLogo from '@/assets/clinlix-logo.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(email, password);
      navigate('/');
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err.message || 'Login failed',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-12 pb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-foreground">Clinlix</span>
        </div>
        <LanguageToggle />
      </div>

      {/* Form */}
      <div className="flex flex-1 flex-col justify-center px-6 pb-12">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="mb-2 text-3xl font-bold text-foreground">{t('welcome_back')}</h1>
          <p className="mb-8 text-muted-foreground">{t('login')}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FloatingInput
              label={t('email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <FloatingInput
              label={t('password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />

            <div className="text-right">
              <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                {t('forgot_password')}
              </Link>
            </div>

            <Button type="submit" className="w-full rounded-xl py-6 text-base font-semibold" disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : t('login')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t('no_account')}{' '}
            <Link to="/signup" className="font-semibold text-primary hover:underline">
              {t('signup')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
