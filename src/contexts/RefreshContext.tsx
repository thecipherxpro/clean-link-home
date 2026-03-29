import { createContext, useContext, useCallback, ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface RefreshContextValue {
  /** @deprecated Use useRegisterRefresh for backward compat only */
  registerRefresh: (fn: (() => Promise<void> | void)) => void;
  unregisterRefresh: () => void;
  triggerRefresh: () => Promise<void>;
}

const RefreshContext = createContext<RefreshContextValue | null>(null);

export const RefreshProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();

  // Pull-to-refresh now invalidates ALL React Query caches
  const triggerRefresh = useCallback(async () => {
    await queryClient.invalidateQueries();
  }, [queryClient]);

  // Legacy no-ops for backward compat (pages no longer need to register)
  const registerRefresh = useCallback(() => {}, []);
  const unregisterRefresh = useCallback(() => {}, []);

  return (
    <RefreshContext.Provider value={{ registerRefresh, unregisterRefresh, triggerRefresh }}>
      {children}
    </RefreshContext.Provider>
  );
};

/**
 * @deprecated No longer needed — pull-to-refresh auto-invalidates React Query cache.
 * Kept as a no-op for backward compatibility during migration.
 */
export function useRegisterRefresh(_fn: () => Promise<void> | void) {
  // No-op: React Query cache invalidation handles refresh
}

export function useRefreshContext() {
  return useContext(RefreshContext);
}
