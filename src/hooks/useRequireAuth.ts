import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSessionStore } from '../stores/session';

interface RequireAuthOptions {
  requirePremium?: boolean;
  redirectTo?: string;
  returnTo?: string;
}

export function useAuthStatus() {
  const user = useSessionStore((s) => s.user);
  const isInitialized = useSessionStore((s) => s.isInitialized);

  return {
    isAuthenticated: !!user,
    isPremium: user?.isPremium ?? false,
    user,
    isReady: isInitialized,
  };
}

export function useRequireAuth(options: RequireAuthOptions = {}) {
  const { requirePremium = false, redirectTo = '/auth/login', returnTo } = options;
  const router = useRouter();
  const authStatus = useAuthStatus();
  const { user, isReady } = authStatus;

  useEffect(() => {
    if (!isReady) return;
    if (!user) {
      const target = returnTo ? `${redirectTo}?returnTo=${encodeURIComponent(returnTo)}` : redirectTo;
      router.replace(target as any);
      return;
    }
    if (requirePremium && !user.isPremium) {
      router.replace('/premium/paywall');
    }
  }, [user, isReady, router, redirectTo, returnTo, requirePremium]);

  return authStatus;
}
