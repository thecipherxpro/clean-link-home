import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

import clinlixLogo from '@/assets/clinlix-logo.png';

type AppRole = 'admin' | 'customer' | 'provider';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: AppRole[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { user, role, loading, initialized, profile } = useAuth();

  // Wait for BOTH auth session AND profile/role to be loaded
  if (loading || !initialized) {
    return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background">
        <img src={clinlixLogo} alt="Clinlix" className="h-16 w-16 rounded-2xl object-contain animate-[fadeInScale_0.8s_ease-out_both]" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Role not yet available — show loading instead of redirecting (handles transient network errors)
  if (!role) {
    return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background">
        <img src={clinlixLogo} alt="Clinlix" className="h-16 w-16 rounded-2xl object-contain animate-[fadeInScale_0.8s_ease-out_both]" />
      </div>
    );
  }

  if (profile && !profile.onboarding_completed) {
    if (role === 'provider') return <Navigate to="/provider-onboarding" replace />;
    return <Navigate to="/onboarding" replace />;
  }

  if (!allowedRoles.includes(role)) {
    if (role === 'admin') return <Navigate to="/admin" replace />;
    if (role === 'provider') return <Navigate to="/provider" replace />;
    return <Navigate to="/customer" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
