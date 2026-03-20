import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

import clinlixLogo from '@/assets/clinlix-logo.png';

const Index = () => {
  const { user, role, profile, loading, initialized } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || !initialized) return;

    if (!user || !role) {
      navigate('/auth', { replace: true });
      return;
    }

    if (profile && !profile.onboarding_completed) {
      navigate(role === 'provider' ? '/provider-onboarding' : '/onboarding', { replace: true });
      return;
    }

    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'provider') navigate('/provider', { replace: true });
    else navigate('/customer', { replace: true });
  }, [user, role, profile, loading, initialized, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white">
      <img src={clinlixLogo} alt="Clinlix" className="h-16 w-16 rounded-2xl object-contain animate-[fadeInScale_0.8s_ease-out_both]" />
    </div>
  );
};

export default Index;
