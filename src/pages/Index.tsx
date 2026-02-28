import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';

const Index = () => {
  const { user, role, profile, loading, initialized } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Wait until auth is fully loaded AND profile/role are fetched
    if (loading || !initialized) return;

    if (!user) {
      navigate('/login', { replace: true });
      return;
    }

    if (!role) {
      navigate('/login', { replace: true });
      return;
    }

    if (profile && !profile.onboarding_completed) {
      if (role === 'provider') {
        navigate('/provider-onboarding', { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
      return;
    }

    if (role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (role === 'provider') {
      navigate('/provider', { replace: true });
    } else {
      navigate('/customer', { replace: true });
    }
  }, [user, role, profile, loading, initialized, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
      <img src={clinlixLogo} alt="Clinlix" className="h-14 w-14 rounded-2xl object-contain animate-pulse" />
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
};

export default Index;
