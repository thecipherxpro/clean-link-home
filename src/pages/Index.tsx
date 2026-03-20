import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { requestPermissionAndSubscribe, sendWelcomeNotification } from '@/lib/push-notifications';

import clinlixLogo from '@/assets/clinlix-logo.png';

const Index = () => {
  const { user, role, profile, loading, initialized } = useAuth();
  const navigate = useNavigate();
  const welcomeSent = useRef(false);

  useEffect(() => {
    if (loading || !initialized) return;

    if (!user) {
      navigate('/auth', { replace: true });
      return;
    }

    if (!role) {
      navigate('/auth', { replace: true });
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

    // Navigate to role home
    if (role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (role === 'provider') {
      navigate('/provider', { replace: true });
    } else {
      navigate('/customer', { replace: true });
    }

    // Request push permission + welcome notification after 3 seconds
    if (!welcomeSent.current && user && role) {
      welcomeSent.current = true;
      setTimeout(async () => {
        const subscribed = await requestPermissionAndSubscribe(user.id);
        if (subscribed) {
          await sendWelcomeNotification(user.id, role);
        }
      }, 3000);
    }
  }, [user, role, profile, loading, initialized, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white">
      <img src={clinlixLogo} alt="Clinlix" className="h-16 w-16 rounded-2xl object-contain animate-[fadeInScale_0.8s_ease-out_both]" />
    </div>
  );
};

export default Index;
