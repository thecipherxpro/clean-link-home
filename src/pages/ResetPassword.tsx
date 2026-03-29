import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import LanguageToggle from '@/components/LanguageToggle';
import { Lock, Loader2, CheckCircle2 } from 'lucide-react';

const ResetPassword = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: t('error'), description: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    if (password.length < 6) {
      toast({ title: t('error'), description: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      setDone(true);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <div className="flex items-center justify-end px-5 pt-6">
        <LanguageToggle />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <div className="w-full max-w-sm">
          {done ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-primary" />
              <h1 className="text-2xl font-bold text-foreground mb-2">{t('success')}</h1>
              <p className="text-muted-foreground mb-6">Your password has been updated.</p>
              <Button onClick={() => navigate('/auth')} className="rounded-xl">
                {t('login')}
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-8 text-center">
                <Lock className="mx-auto mb-4 h-12 w-12 text-primary" />
                <h1 className="text-2xl font-bold text-foreground">{t('reset_password')}</h1>
                <p className="mt-2 text-sm text-muted-foreground">Enter your new password below.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <FloatingInput label={t('password')} type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                <FloatingInput label={t('confirm_password')} type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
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

export default ResetPassword;
