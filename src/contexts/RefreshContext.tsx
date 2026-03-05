import { createContext, useContext, useRef, useCallback, ReactNode } from 'react';

type RefreshFn = () => Promise<void> | void;

interface RefreshContextValue {
  registerRefresh: (fn: RefreshFn) => void;
  unregisterRefresh: () => void;
  triggerRefresh: () => Promise<void>;
}

const RefreshContext = createContext<RefreshContextValue | null>(null);

export const RefreshProvider = ({ children }: { children: ReactNode }) => {
  const refreshRef = useRef<RefreshFn | null>(null);

  const registerRefresh = useCallback((fn: RefreshFn) => {
    refreshRef.current = fn;
  }, []);

  const unregisterRefresh = useCallback(() => {
    refreshRef.current = null;
  }, []);

  const triggerRefresh = useCallback(async () => {
    if (refreshRef.current) {
      await refreshRef.current();
    }
  }, []);

  return (
    <RefreshContext.Provider value={{ registerRefresh, unregisterRefresh, triggerRefresh }}>
      {children}
    </RefreshContext.Provider>
  );
};

/**
 * Hook for pages to register their refresh function.
 * Call with a stable callback (wrap in useCallback).
 */
export function useRegisterRefresh(fn: RefreshFn) {
  const ctx = useContext(RefreshContext);
  // Register on mount, unregister on unmount
  // Using useEffect inline to avoid extra import
  const { useEffect } = require('react');
  useEffect(() => {
    ctx?.registerRefresh(fn);
    return () => ctx?.unregisterRefresh();
  }, [fn, ctx]);
}

export function useRefreshContext() {
  return useContext(RefreshContext);
}
