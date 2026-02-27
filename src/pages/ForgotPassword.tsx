import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import LanguageToggle from '@/components/LanguageToggle';
import { ArrowLeft, Mail, Loader2, CheckCircle2 } from 'lucide-react';

const ForgotPassword = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      setSent(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex items-center justify-between px-5 pt-6">
        <button onClick={() => navigate('/login')} className="flex h-9 w-9 items-center justify-center rounded-xl bg-card border border-border">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <LanguageToggle />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <div className="w-full max-w-sm">
          {sent ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-primary" />
              <h1 className="text-2xl font-bold text-foreground mb-2">{t('reset_password')}</h1>
              <p className="text-muted-foreground mb-6">Check your email for a password reset link.</p>
              <Button variant="outline" onClick={() => navigate('/login')} className="rounded-xl">
                {t('back')} {t('login')}
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-8 text-center">
                <Mail className="mx-auto mb-4 h-12 w-12 text-primary" />
                <h1 className="text-2xl font-bold text-foreground">{t('reset_password')}</h1>
                <p className="mt-2 text-sm text-muted-foreground">Enter your email and we'll send you a reset link.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <FloatingInput label={t('email')} type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                <Button type="submit" disabled={loading} className="w-full rounded-xl h-12 text-base">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('reset_password')}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
